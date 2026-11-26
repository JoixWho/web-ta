const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT=__dirname;
const PORT=Number(process.env.PORT||3000);
const wordCache=new Map();
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8'};
const sendJson=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
const metaText=(meta,key)=>String(meta?.[key]?.value||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();

async function lookupWord(rawWord){
  const word=rawWord.trim().toLowerCase();
  const cached=wordCache.get(word);if(cached&&cached.until>Date.now())return cached.value;
  const dictionaryTask=fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,{signal:AbortSignal.timeout(7000)}).then(async response=>{
    if(!response.ok)throw new Error('Word lookup unavailable');const entries=await response.json();const entry=entries[0];const phonetics=entry?.phonetics||[];const selected=phonetics.find(item=>item.text||item.audio)||{};const meaning=(entry?.meanings||[]).find(item=>item.definitions?.length)||{};const definition=meaning.definitions?.[0]||{};
    return {phonetic:selected.text||entry?.phonetic||null,audioUrl:selected.audio||phonetics.find(item=>item.audio)?.audio||null,definition:definition.definition||null,partOfSpeech:meaning.partOfSpeech||null,example:definition.example||null,sourceName:'Free Dictionary API'};
  }).catch(()=>({phonetic:null,audioUrl:null,definition:null,partOfSpeech:null,example:null,sourceName:'Free Dictionary API'}));
  const imageTask=(async()=>{
    try{
      const params=new URLSearchParams({action:'query',format:'json',origin:'*',generator:'search',gsrsearch:word,gsrnamespace:'6',gsrlimit:'1',prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:'520'});
      const response=await fetch(`https://commons.wikimedia.org/w/api.php?${params}`,{headers:{'User-Agent':'LinguaLearning/1.0 (free English-learning website)'},signal:AbortSignal.timeout(7000)});
      if(!response.ok)throw new Error('Image lookup unavailable');const data=await response.json();const page=Object.values(data.query?.pages||{}).find(item=>item.imageinfo?.[0]?.thumburl||item.imageinfo?.[0]?.url);const info=page?.imageinfo?.[0];const metadata=info?.extmetadata||{};
      return {imageUrl:info?.thumburl||info?.url||null,imagePage:info?.descriptionurl||null,imageTitle:page?.title||null,license:metaText(metadata,'LicenseShortName')||null,attribution:metaText(metadata,'Artist')||metaText(metadata,'Credit')||null};
    }catch{return {imageUrl:null,imagePage:null,imageTitle:null,license:null,attribution:null};}
  })();
  const [dictionary,image]=await Promise.all([dictionaryTask,imageTask]);
  const result={word,...dictionary,...image};wordCache.set(word,{value:result,until:Date.now()+6*60*60_000});
  return result;
}

async function translateToVietnamese(text){
  try{
    const query=new URLSearchParams({q:String(text).slice(0,240),langpair:'en|vi'});
    const response=await fetch(`https://api.mymemory.translated.net/get?${query}`,{signal:AbortSignal.timeout(5000)});
    if(!response.ok)return null;const data=await response.json();const translated=data.responseData?.translatedText;
    return translated&&translated.toLowerCase()!==String(text).toLowerCase()?translated:null;
  }catch{return null;}
}

const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/api/word'&&req.method==='GET'){
      const word=String(url.searchParams.get('word')||'').trim();
      if(!word||word.length>60||!/^[a-zA-Z][a-zA-Z' -]*$/.test(word))return sendJson(res,400,{error:'Nhập một từ hoặc cụm từ tiếng Anh hợp lệ.'});
      const result={...await lookupWord(word)};
      if(url.searchParams.get('translate')==='1'){
        const [vietnameseMeaning,vietnameseExample]=await Promise.all([
          translateToVietnamese(word),
          result.example?translateToVietnamese(result.example):Promise.resolve(null),
        ]);
        result.vietnameseMeaning=vietnameseMeaning;
        result.vietnameseExample=vietnameseExample;
        if(!result.definition&&!result.vietnameseMeaning)return sendJson(res,404,{error:'Chưa tìm thấy từ này. Hãy thử từ khác.'});
      }
      return sendJson(res,200,result);
    }
    let requested=decodeURIComponent(url.pathname);if(requested==='/')requested='/index.html';
    if(!['/index.html','/app.js','/styles.css','/curriculum.json','/word-bank.json'].includes(requested))return sendJson(res,404,{error:'Không tìm thấy trang.'});
    const file=path.join(ROOT,requested.slice(1));
    fs.readFile(file,(error,content)=>{if(error)return sendJson(res,404,{error:'Không tìm thấy trang.'});res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(content);});
  }catch(error){console.error(error);if(!res.headersSent)sendJson(res,500,{error:'Nguồn từ điển đang bận. Hãy thử lại sau ít phút.'});}
});

server.listen(PORT,'0.0.0.0',()=>console.log(`Lingua đang chạy tại http://localhost:${PORT}`));
process.on('SIGINT',()=>server.close(()=>process.exit(0)));
process.on('SIGTERM',()=>server.close(()=>process.exit(0)));
