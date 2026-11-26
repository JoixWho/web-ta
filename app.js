const $ = selector => document.querySelector(selector);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const api = async (path,options={})=>{const headers={...(options.headers||{})};if(options.body)headers['Content-Type']='application/json';const response=await fetch(path,{credentials:'same-origin',headers,...options});const body=await response.json().catch(()=>({}));if(!response.ok)throw new Error(body.error||'Không thể kết nối máy chủ.');return body;};
const state={levels:[],lessons:[],level:'A1',lesson:null,words:[],wordIndex:0,studied:new Set(),online:new Map(),completed:new Set(),translations:new Map(),quiz:null,imageObserver:null,requestQueue:[],activeRequests:0,visibleLessons:18,lessonQuery:'',vocabularyCount:0};
const conversationTopics=[
  {level:'A1',title:'Chào hỏi hằng ngày',description:'Chào hỏi lịch sự và bắt đầu một cuộc trò chuyện ngắn.',emoji:'👋',items:`hello|xin chào|Hello, Mai. How are you today?|Chào Mai. Hôm nay bạn thế nào?|👋;good morning|chào buổi sáng|Good morning, everyone.|Chào buổi sáng mọi người.|🌅;good afternoon|chào buổi chiều|Good afternoon. Welcome in.|Chào buổi chiều. Mời bạn vào.|☀️;good evening|chào buổi tối|Good evening. It is nice to see you.|Chào buổi tối. Rất vui được gặp bạn.|🌆;how are you|bạn khỏe không|Hi, Tom. How are you?|Chào Tom. Bạn khỏe không?|🙂;I am fine|tôi khỏe|I am fine, thank you.|Tôi khỏe, cảm ơn bạn.|😊;please|làm ơn|Please come in and sit down.|Mời bạn vào và ngồi xuống.|🙏;thank you|cảm ơn bạn|Thank you for your help.|Cảm ơn bạn đã giúp đỡ.|💐;you are welcome|không có gì|You are welcome. Have a nice day.|Không có gì. Chúc bạn một ngày tốt lành.|🤝;goodbye|tạm biệt|Goodbye. See you tomorrow.|Tạm biệt. Hẹn gặp bạn ngày mai.|👋`},
  {level:'A1',title:'Giới thiệu bản thân',description:'Nói tên, quê quán, nơi ở và làm quen với người mới.',emoji:'🧑‍🤝‍🧑',items:`my name is|tên tôi là|My name is Linh. What is your name?|Tên tôi là Linh. Bạn tên gì?|🪪;what is your name|bạn tên gì|Hello. What is your name?|Xin chào. Bạn tên gì?|💬;I am from|tôi đến từ|I am from Da Nang, Vietnam.|Tôi đến từ Đà Nẵng, Việt Nam.|🗺️;I live in|tôi sống ở|I live in a small apartment near the park.|Tôi sống trong một căn hộ nhỏ gần công viên.|🏠;I am a student|tôi là học sinh sinh viên|I am a student at the local college.|Tôi là sinh viên ở trường cao đẳng địa phương.|🎓;I work as|tôi làm nghề|I work as a graphic designer.|Tôi làm nghề thiết kế đồ họa.|💼;this is my friend|đây là bạn tôi|This is my friend, An.|Đây là bạn tôi, An.|🧑‍🤝‍🧑;nice to meet you|rất vui được gặp bạn|Nice to meet you. I have heard a lot about you.|Rất vui được gặp bạn. Tôi đã nghe nhiều về bạn.|🤝;how old are you|bạn bao nhiêu tuổi|How old are you, if you do not mind my asking?|Nếu bạn không phiền thì bạn bao nhiêu tuổi?|🎂;see you later|hẹn gặp lại|I have to go now. See you later!|Bây giờ tôi phải đi rồi. Hẹn gặp lại nhé!|👋`},
  {level:'A2',title:'Trò chuyện xã giao',description:'Hỏi thăm, đáp lời và duy trì cuộc trò chuyện tự nhiên.',emoji:'💬',items:`how is it going|mọi chuyện thế nào|Hi, Alex. How is it going?|Chào Alex. Mọi chuyện thế nào?|🙂;what do you do|bạn làm nghề gì|What do you do for work?|Bạn làm nghề gì?|💼;what about you|còn bạn thì sao|I enjoy cooking. What about you?|Tôi thích nấu ăn. Còn bạn thì sao?|🔄;that sounds great|nghe hay đấy|A picnic this weekend? That sounds great.|Cuối tuần này đi dã ngoại nhé? Nghe hay đấy.|🌳;me too|tôi cũng vậy|I love this song. Me too!|Tôi thích bài hát này. Tôi cũng vậy!|🎵;not really|không hẳn|Do you watch football? Not really.|Bạn có xem bóng đá không? Không hẳn.|🤷;I think so|tôi nghĩ vậy|Is the cafe open? I think so.|Quán cà phê mở cửa chứ? Tôi nghĩ vậy.|☕;maybe later|có lẽ để sau|I am busy right now. Maybe later.|Bây giờ tôi đang bận. Có lẽ để sau nhé.|🕒;have a nice day|chúc bạn một ngày vui vẻ|Thanks for stopping by. Have a nice day!|Cảm ơn bạn đã ghé qua. Chúc bạn một ngày vui vẻ!|☀️;what do you like|bạn thích điều gì|What do you like to do in your free time?|Bạn thích làm gì lúc rảnh?|🎨`},
  {level:'A2',title:'Hỏi đường và nhờ giúp đỡ',description:'Đặt câu hỏi lịch sự khi cần tìm thông tin hoặc trợ giúp.',emoji:'🧭',items:`excuse me|xin lỗi cho tôi hỏi|Excuse me, where is the nearest station?|Xin lỗi cho tôi hỏi, ga gần nhất ở đâu?|🙋;can you help me|bạn có thể giúp tôi không|Can you help me carry this bag?|Bạn có thể giúp tôi mang chiếc túi này không?|🤝;could you repeat that|bạn có thể nhắc lại không|Could you repeat that a little more slowly?|Bạn có thể nhắc lại chậm hơn một chút không?|🔁;could you speak slowly|bạn có thể nói chậm không|I am learning English. Could you speak slowly?|Tôi đang học tiếng Anh. Bạn có thể nói chậm không?|🐢;where can I find|tôi có thể tìm ở đâu|Where can I find the bus stop?|Tôi có thể tìm trạm xe buýt ở đâu?|🔎;how do I get to|tôi đi đến đó bằng cách nào|How do I get to the city center?|Tôi đi đến trung tâm thành phố bằng cách nào?|🗺️;what does this mean|điều này có nghĩa là gì|What does this sign mean?|Tấm biển này có nghĩa là gì?|❔;can I borrow|tôi có thể mượn không|Can I borrow your pen for a moment?|Tôi có thể mượn bút của bạn một lát không?|✏️;show me please|làm ơn chỉ cho tôi|Could you show me the way, please?|Làm ơn chỉ đường cho tôi được không?|👉;thank you for helping|cảm ơn vì đã giúp đỡ|Thank you for helping me find the hotel.|Cảm ơn bạn đã giúp tôi tìm khách sạn.|💐`},
  {level:'A2',title:'Lên kế hoạch và hẹn gặp',description:'Rủ bạn bè đi chơi, chọn thời gian và đổi lịch hẹn.',emoji:'📅',items:`are you free|bạn có rảnh không|Are you free this Saturday afternoon?|Chiều thứ Bảy này bạn có rảnh không?|🗓️;would you like to|bạn có muốn|Would you like to have lunch with us?|Bạn có muốn ăn trưa cùng chúng tôi không?|🍽️;let us meet|chúng ta hãy gặp nhau|Let us meet outside the library at six.|Chúng ta gặp nhau bên ngoài thư viện lúc sáu giờ nhé.|📍;what time works|mấy giờ thì tiện|What time works best for you?|Mấy giờ thì tiện nhất cho bạn?|⏰;how about Friday|thứ Sáu thì sao|How about Friday evening instead?|Hay là tối thứ Sáu nhé?|🌆;that works for me|thế thì tiện cho tôi|Three o'clock? That works for me.|Ba giờ nhé? Thế thì tiện cho tôi.|✅;I cannot make it|tôi không đến được|I am sorry, but I cannot make it tonight.|Xin lỗi, tối nay tôi không đến được.|🙁;maybe next time|có lẽ lần sau|No problem. Maybe next time.|Không sao. Có lẽ để lần sau nhé.|🔜;see you there|hẹn gặp bạn ở đó|Great. See you there at noon.|Tuyệt. Hẹn gặp bạn ở đó vào buổi trưa.|👋;sounds like a plan|nghe có vẻ ổn đấy|Dinner at seven? Sounds like a plan.|Ăn tối lúc bảy giờ nhé? Nghe có vẻ ổn đấy.|🍜`},
  {level:'A2',title:'Gọi điện và nhắn tin',description:'Bắt đầu cuộc gọi, để lại lời nhắn và hẹn gọi lại.',emoji:'📱',items:`hello this is|xin chào tôi là|Hello, this is Minh calling.|Xin chào, Minh đang gọi đây.|📞;can I speak to|cho tôi nói chuyện với|Can I speak to Ms. Hoa, please?|Làm ơn cho tôi nói chuyện với cô Hoa được không?|🗣️;hold on a moment|chờ một lát|Hold on a moment. I will get him.|Chờ một lát. Tôi sẽ gọi anh ấy.|⏳;leave a message|để lại lời nhắn|Can I leave a message for her?|Tôi có thể để lại lời nhắn cho cô ấy không?|📝;call me back|gọi lại cho tôi|Please call me back when you are free.|Khi nào rảnh hãy gọi lại cho tôi nhé.|↩️;send me a text|nhắn tin cho tôi|Send me a text when you arrive.|Khi đến nơi hãy nhắn tin cho tôi nhé.|💬;I will call you later|tôi sẽ gọi lại sau|I am in a meeting. I will call you later.|Tôi đang họp. Tôi sẽ gọi lại sau.|🕒;I missed your call|tôi đã nhỡ cuộc gọi của bạn|Sorry, I missed your call earlier.|Xin lỗi, lúc nãy tôi đã nhỡ cuộc gọi của bạn.|📵;the line is busy|đường dây đang bận|The line is busy. I will try again soon.|Đường dây đang bận. Tôi sẽ thử lại sớm.|📶;talk to you soon|nói chuyện với bạn sau nhé|Thanks for calling. Talk to you soon.|Cảm ơn bạn đã gọi. Nói chuyện với bạn sau nhé.|👋`},
  {level:'B1',title:'Giới thiệu trong môi trường công việc',description:'Nói về vai trò, nhóm làm việc và trách nhiệm của bạn.',emoji:'💼',items:`colleague|đồng nghiệp|This is my colleague, David, from the design team.|Đây là đồng nghiệp David của tôi ở nhóm thiết kế.|🧑‍💼;department|phòng ban|I work in the marketing department.|Tôi làm ở phòng tiếp thị.|🏢;role|vai trò|My role focuses on customer research.|Vai trò của tôi tập trung vào nghiên cứu khách hàng.|🪪;responsibility|trách nhiệm|One of my main responsibilities is training new staff.|Một trong những trách nhiệm chính của tôi là đào tạo nhân viên mới.|📋;report to|báo cáo cho|I report to the regional manager.|Tôi báo cáo cho giám đốc khu vực.|📊;work on|làm về|I work on projects for small businesses.|Tôi làm các dự án cho doanh nghiệp nhỏ.|🛠️;in charge of|phụ trách|She is in charge of the new product launch.|Cô ấy phụ trách ra mắt sản phẩm mới.|🎯;based in|đặt trụ sở tại|Our team is based in Ho Chi Minh City.|Nhóm chúng tôi đặt trụ sở tại Thành phố Hồ Chí Minh.|📍;experience|kinh nghiệm|I have five years of experience in sales.|Tôi có năm năm kinh nghiệm bán hàng.|📈;pleased to meet you|rất vui được gặp bạn|I am pleased to meet you. I have heard about your work.|Rất vui được gặp bạn. Tôi đã nghe nói về công việc của bạn.|🤝`},
  {level:'B1',title:'Tham gia cuộc họp',description:'Theo dõi chương trình họp, nêu ý kiến và thống nhất việc cần làm.',emoji:'🗓️',items:`agenda|chương trình họp|The agenda includes a review of this month's results.|Chương trình họp gồm phần xem lại kết quả tháng này.|📝;attendee|người tham dự|Please send the notes to all attendees.|Hãy gửi ghi chú cho tất cả người tham dự.|👥;meeting minutes|biên bản cuộc họp|I will share the meeting minutes this afternoon.|Chiều nay tôi sẽ chia sẻ biên bản cuộc họp.|📄;item|hạng mục|Can we move to the next item on the agenda?|Chúng ta chuyển sang hạng mục tiếp theo nhé?|➡️;raise a point|nêu một ý kiến|I would like to raise a point about the schedule.|Tôi muốn nêu một ý kiến về lịch trình.|🙋;agree with|đồng ý với|I agree with your recommendation.|Tôi đồng ý với đề xuất của bạn.|✅;disagree with|không đồng ý với|I respectfully disagree with that conclusion.|Tôi xin phép không đồng ý với kết luận đó.|⚖️;follow up|theo dõi tiếp|I will follow up with the supplier tomorrow.|Ngày mai tôi sẽ liên hệ tiếp với nhà cung cấp.|🔁;action item|việc cần thực hiện|Each action item needs an owner and a due date.|Mỗi việc cần thực hiện cần có người phụ trách và hạn hoàn thành.|☑️;deadline|hạn chót|The deadline for the draft is next Wednesday.|Hạn chót cho bản nháp là thứ Tư tuần sau.|⏰`},
  {level:'B1',title:'Viết email công việc',description:'Trao đổi qua email, gửi tệp và xác nhận thông tin.',emoji:'✉️',items:`subject line|dòng tiêu đề|Please add the project name to the subject line.|Hãy thêm tên dự án vào dòng tiêu đề.|📝;attachment|tệp đính kèm|I have included the latest report as an attachment.|Tôi đã đính kèm báo cáo mới nhất.|📎;forward|chuyển tiếp|Could you forward the message to the whole team?|Bạn có thể chuyển tiếp tin nhắn cho cả nhóm không?|➡️;reply|trả lời|Please reply by the end of the day.|Vui lòng trả lời trước cuối ngày.|↩️;copy someone|gửi bản sao cho ai|Please copy the project lead on your email.|Vui lòng gửi bản sao email cho trưởng dự án.|👥;clarify|làm rõ|I am writing to clarify the next steps.|Tôi viết email này để làm rõ các bước tiếp theo.|🔎;confirm|xác nhận|Could you confirm that you received the file?|Bạn có thể xác nhận đã nhận được tệp không?|✅;appreciate|trân trọng cảm kích|I appreciate your quick response.|Tôi rất cảm kích vì bạn đã phản hồi nhanh.|💐;regards|trân trọng|Best regards, Linh.|Trân trọng, Linh.|✍️;as discussed|như đã trao đổi|As discussed, I have updated the schedule.|Như đã trao đổi, tôi đã cập nhật lịch trình.|📅`},
  {level:'B1',title:'Phối hợp và phản hồi trong nhóm',description:'Đề xuất, góp ý và phối hợp hoàn thành công việc.',emoji:'🧩',items:`collaborate|cộng tác|We collaborate with the research team every week.|Chúng tôi cộng tác với nhóm nghiên cứu mỗi tuần.|🤝;contribute|đóng góp|Everyone can contribute ideas to the plan.|Mọi người đều có thể đóng góp ý tưởng cho kế hoạch.|💡;take ownership|nhận trách nhiệm|I will take ownership of the customer feedback report.|Tôi sẽ nhận trách nhiệm về báo cáo phản hồi khách hàng.|🙋;feedback|ý kiến phản hồi|Thank you for the helpful feedback on my draft.|Cảm ơn bạn đã góp ý hữu ích cho bản nháp của tôi.|🗨️;suggestion|đề xuất|That is a useful suggestion. Let us try it.|Đó là một đề xuất hữu ích. Hãy thử nhé.|💡;priority|ưu tiên|Our top priority is fixing the login issue.|Ưu tiên hàng đầu của chúng ta là sửa lỗi đăng nhập.|⭐;support|hỗ trợ|I can support you with the data analysis.|Tôi có thể hỗ trợ bạn phân tích dữ liệu.|🫱;challenge|thách thức|The main challenge is the short timeline.|Thách thức chính là thời gian quá gấp.|🧗;compromise|thỏa hiệp|We found a compromise that works for both teams.|Chúng tôi tìm được một thỏa hiệp phù hợp cho cả hai nhóm.|⚖️;keep me posted|cập nhật cho tôi nhé|Keep me posted if the delivery date changes.|Hãy cập nhật cho tôi nếu ngày giao hàng thay đổi.|📬`},
  {level:'B2',title:'Trả lời phỏng vấn xin việc',description:'Trình bày kinh nghiệm, thế mạnh và định hướng nghề nghiệp.',emoji:'🎤',items:`qualification|trình độ chuyên môn|My qualifications include a degree in finance.|Trình độ chuyên môn của tôi gồm bằng tài chính.|🎓;strength|điểm mạnh|One of my strengths is explaining complex ideas clearly.|Một trong những điểm mạnh của tôi là giải thích ý tưởng phức tạp một cách rõ ràng.|💪;weakness|điểm yếu|I used to struggle with delegation, but I have improved.|Trước đây tôi gặp khó khăn khi giao việc, nhưng tôi đã tiến bộ.|🪞;achievement|thành tựu|My biggest achievement was leading the redesign.|Thành tựu lớn nhất của tôi là dẫn dắt việc thiết kế lại.|🏆;career path|lộ trình nghề nghiệp|This role fits well with my career path.|Vị trí này rất phù hợp với lộ trình nghề nghiệp của tôi.|🛤️;opportunity|cơ hội|I see this position as an opportunity to grow.|Tôi xem vị trí này là cơ hội để phát triển.|🌱;I led a team|tôi đã dẫn dắt một nhóm|I led a team of eight during the product launch.|Tôi đã dẫn dắt nhóm tám người trong đợt ra mắt sản phẩm.|👥;I am interested in|tôi quan tâm đến|I am interested in the company's approach to sustainability.|Tôi quan tâm đến cách công ty tiếp cận vấn đề phát triển bền vững.|🔎;thank you for your time|cảm ơn vì đã dành thời gian|Thank you for your time and consideration.|Cảm ơn anh chị đã dành thời gian và cân nhắc hồ sơ của tôi.|🙏;notice period|thời hạn báo trước khi nghỉ việc|My notice period is four weeks.|Thời hạn báo trước khi nghỉ việc của tôi là bốn tuần.|📅`},
  {level:'B2',title:'Thuyết trình trong công việc',description:'Dẫn dắt bài trình bày, nhấn mạnh ý chính và mời đặt câu hỏi.',emoji:'📊',items:`key takeaway|điểm chính cần ghi nhớ|The key takeaway is that early feedback saves time.|Điểm chính cần ghi nhớ là phản hồi sớm giúp tiết kiệm thời gian.|💡;first of all|trước hết|First of all, let us look at the customer data.|Trước hết, hãy xem dữ liệu khách hàng.|1️⃣;in summary|tóm lại|In summary, the pilot was successful.|Tóm lại, chương trình thử nghiệm đã thành công.|📝;as you can see|như bạn có thể thấy|As you can see, monthly costs have fallen.|Như bạn có thể thấy, chi phí hằng tháng đã giảm.|📉;move on to|chuyển sang|I will now move on to the implementation plan.|Bây giờ tôi sẽ chuyển sang kế hoạch triển khai.|➡️;let me explain|để tôi giải thích|Let me explain how the new process works.|Để tôi giải thích quy trình mới hoạt động thế nào.|🗣️;question and answer|hỏi đáp|We will finish with a short question and answer session.|Chúng ta sẽ kết thúc bằng phần hỏi đáp ngắn.|❔;visual aid|phương tiện trực quan|This chart is a useful visual aid.|Biểu đồ này là phương tiện trực quan hữu ích.|📈;main point|ý chính|The main point is easy to miss in the details.|Ý chính dễ bị bỏ sót giữa các chi tiết.|🎯;any questions|có câu hỏi nào không|That is the end of my presentation. Any questions?|Phần trình bày của tôi đến đây là hết. Có câu hỏi nào không?|🙋`},
  {level:'B2',title:'Xử lý bất đồng chuyên nghiệp',description:'Thể hiện sự đồng cảm, cân nhắc phương án và tìm điểm chung.',emoji:'🤝',items:`I see your point|tôi hiểu ý bạn|I see your point about the cost.|Tôi hiểu ý bạn về chi phí.|👂;I understand your concern|tôi hiểu mối lo ngại của bạn|I understand your concern about the timeline.|Tôi hiểu mối lo ngại của bạn về thời gian.|🫶;may I suggest|tôi xin đề xuất|May I suggest a smaller pilot first?|Tôi xin đề xuất bắt đầu bằng một thử nghiệm nhỏ hơn được không?|💡;what if we|nếu chúng ta thử|What if we move the launch to next month?|Nếu chúng ta chuyển ngày ra mắt sang tháng sau thì sao?|🔄;find common ground|tìm điểm chung|We need to find common ground before deciding.|Chúng ta cần tìm điểm chung trước khi quyết định.|🤝;let us consider|hãy cùng cân nhắc|Let us consider the impact on the support team.|Hãy cùng cân nhắc tác động đến nhóm hỗ trợ.|⚖️;alternative approach|cách tiếp cận thay thế|An alternative approach could reduce the risk.|Một cách tiếp cận thay thế có thể giảm rủi ro.|🛤️;from my perspective|theo góc nhìn của tôi|From my perspective, the customer needs come first.|Theo góc nhìn của tôi, nhu cầu khách hàng cần được ưu tiên.|👁️;I take your point|tôi hiểu lập luận của bạn|I take your point, and I will review the figures again.|Tôi hiểu lập luận của bạn và sẽ xem lại số liệu.|✅;agree to disagree|chấp nhận bất đồng|We may have to agree to disagree on this detail.|Có lẽ chúng ta phải chấp nhận bất đồng về chi tiết này.|☯️`},
  {level:'C1',title:'Kết nối và thương lượng',description:'Tạo đồng thuận, làm rõ kỳ vọng và xây dựng thỏa thuận đôi bên.',emoji:'🌐',items:`mutually beneficial|có lợi cho cả hai bên|We are looking for a mutually beneficial arrangement.|Chúng tôi đang tìm một thỏa thuận có lợi cho cả hai bên.|⚖️;common ground|điểm chung|The two teams found common ground on the delivery plan.|Hai nhóm tìm được điểm chung về kế hoạch giao hàng.|🤝;in the long term|về lâu dài|This investment should reduce costs in the long term.|Khoản đầu tư này sẽ giúp giảm chi phí về lâu dài.|📈;preliminary agreement|thỏa thuận sơ bộ|Both sides reached a preliminary agreement yesterday.|Hai bên đã đạt thỏa thuận sơ bộ vào hôm qua.|📝;I would be open to|tôi sẵn sàng cân nhắc|I would be open to extending the trial period.|Tôi sẵn sàng cân nhắc kéo dài thời gian thử nghiệm.|🚪;firm offer|đề nghị chính thức|We expect to receive a firm offer next week.|Chúng tôi dự kiến nhận được đề nghị chính thức vào tuần tới.|📄;leverage|đòn bẩy lợi thế|The partnership gives us leverage in the negotiation.|Quan hệ đối tác tạo cho chúng tôi lợi thế khi thương lượng.|♟️;clarify expectations|làm rõ kỳ vọng|Let us clarify expectations before signing the contract.|Hãy làm rõ kỳ vọng trước khi ký hợp đồng.|🔎;reach consensus|đạt được đồng thuận|The committee worked hard to reach consensus.|Ủy ban đã nỗ lực để đạt được đồng thuận.|✅;follow-up meeting|cuộc họp tiếp theo|We scheduled a follow-up meeting for early June.|Chúng tôi đã lên lịch cuộc họp tiếp theo vào đầu tháng Sáu.|📅`},
];
const dialogueActivities={
  'Chào hỏi hằng ngày':{description:'Hoàn thành lời chào và câu trả lời trong cuộc trò chuyện.',lines:[['Mai','Good morning, Alex. ','how are you',' today?'],['Alex','I am fine, ','thank you','. How are you?'],['Mai',' ','I am fine',' too, thanks.'],['Alex','Here is your coffee. ','thank you',' for the coffee.'],['Mai',' ','you are welcome','! See you tomorrow.'],['Alex',' ','goodbye',', Mai!']]},
  'Giới thiệu bản thân':{description:'Điền các câu giới thiệu khi hai người mới gặp nhau.',lines:[['An','Hello. ','what is your name','?'],['Binh',' ','my name is',' Binh.'],['An','Where are you from? ','I am from',' Hue.'],['Binh','What do you do? ','I am a student',' at the university.'],['An',' ','nice to meet you',', Binh!']]},
  'Trò chuyện xã giao':{description:'Chọn cụm từ phù hợp để giữ cuộc trò chuyện tự nhiên.',lines:[['Mai','Hi, Sam. ','how is it going','?'],['Sam','Pretty well. ','what about you','?'],['Mai','I love jazz. ','me too','!'],['Sam','Would you like to get coffee? ','that sounds great','.'],['Mai','Do you play tennis? ','not really','.']]},
  'Hỏi đường và nhờ giúp đỡ':{description:'Hoàn thành những câu hỏi lịch sự khi cần trợ giúp.',lines:[['Linh',' ','excuse me',', can you help me?'],['Tom','Of course. What do you need?'],['Linh',' ','could you repeat that',' a little more slowly?'],['Tom','Sure. The bus stop is around the corner.'],['Linh',' ','thank you for helping',' me!']]},
  'Lên kế hoạch và hẹn gặp':{description:'Điền lời mời và câu trả lời để sắp xếp một buổi gặp.',lines:[['An',' ','are you free',' this Saturday?'],['Mai','Yes. ','would you like to',' see a movie?'],['An',' ','how about Friday',' evening instead?'],['Mai','Six o’clock? ','that works for me','.'],['An','Sorry, ','I cannot make it',' tonight.'],['Mai','No worries. ','maybe next time','.']]},
  'Gọi điện và nhắn tin':{description:'Hoàn thành cuộc gọi ngắn và để lại lời nhắn.',lines:[['Minh',' ','hello this is',' Minh calling.'],['Receptionist','Hello, Minh. ','can I speak to',' Ms. Lan?'],['Minh',' ','hold on a moment',', please.'],['Receptionist','She is away. Would you like to ','leave a message','?'],['Minh','Please ask her to ','call me back',' this afternoon.'],['Receptionist','Certainly. ','talk to you soon','!']]},
  'Giới thiệu trong môi trường công việc':{description:'Điền từ phù hợp khi giới thiệu vai trò và nhóm làm việc.',lines:[['David','What is your ','role',' on the team?'],['Linh','I work in the marketing ','department','.'],['David','Are you ','in charge of',' the new campaign?'],['Linh','Yes, and I ','report to',' the regional manager.'],['David','How much ','experience',' do you have?'],['Linh','Five years. ','pleased to meet you','!']]},
  'Tham gia cuộc họp':{description:'Hoàn thành các câu thường dùng khi thảo luận trong cuộc họp.',lines:[['Mai','Let us review the ','agenda',' first.'],['An','I would like to ','raise a point',' about the schedule.'],['Mai','I ','agree with',' your suggestion.'],['An','I respectfully ','disagree with',' the second point.'],['Mai','I will ','follow up',' with the client.'],['An','What is the ','deadline',' for the report?']]},
  'Viết email công việc':{description:'Điền từ và cụm từ thường xuất hiện trong email công việc.',lines:[['Linh','Please update the ','subject line',' before sending.'],['An','I included the report as an ','attachment','.'],['Linh','Could you ','forward',' this email to Mai?'],['An','I will ','reply',' before noon.'],['Linh','Please ','confirm',' that you received it.'],['An',' ','as discussed',', the deadline has changed.']]},
  'Phối hợp và phản hồi trong nhóm':{description:'Hoàn thành cuộc trao đổi về việc phối hợp và góp ý.',lines:[['Mai','We need to ','collaborate',' across teams.'],['An','I can ','contribute',' the first draft.'],['Mai','I will ','take ownership',' of the final report.'],['An','Could I get your ','feedback',' on this section?'],['Mai','Our top ','priority',' is helping the customer.'],['An','Sure. Please ','keep me posted',' about the timeline.']]},
  'Trả lời phỏng vấn xin việc':{description:'Điền cụm từ thích hợp vào câu trả lời phỏng vấn.',lines:[['Interviewer','What is your main ','qualification',' for this role?'],['Candidate','My greatest ','strength',' is solving problems calmly.'],['Interviewer','What is a professional ','achievement',' you are proud of?'],['Candidate','This role fits my ','career path','.'],['Interviewer','Why are you interested in this job?'],['Candidate','I see it as an ','opportunity',' to grow.'],['Candidate',' ','thank you for your time','.']]},
  'Thuyết trình trong công việc':{description:'Hoàn thành phần mở đầu, chuyển ý và kết luận bài thuyết trình.',lines:[['Linh',' ','first of all',', let us review the results.'],['Linh','The ','key takeaway',' is clear.'],['Linh',' ','as you can see',', revenue has grown.'],['Linh','Now I will ','move on to',' the next section.'],['Linh',' ','in summary',', the plan is on track.'],['Linh','Do you have ','any questions',' before we finish?']]},
  'Xử lý bất đồng chuyên nghiệp':{description:'Điền cụm từ giúp trao đổi bất đồng một cách chuyên nghiệp.',lines:[['Mai',' ','I see your point',', but I see one risk.'],['An',' ','I understand your concern',' about the cost.'],['Mai',' ','may I suggest',' a short pilot?'],['An','Can we ','find common ground',' first?'],['Mai','An ','alternative approach',' could reduce the risk.'],['An','Let us ','agree to disagree',' on that detail.']]},
  'Kết nối và thương lượng':{description:'Hoàn thành cuộc trao đổi để tiến tới một thỏa thuận.',lines:[['Linh','We are looking for a ','mutually beneficial',' agreement.'],['An','Both teams have ','common ground',' on timing.'],['Linh',' ','in the long term',', this partnership could help us both.'],['An','We reached a ','preliminary agreement',' yesterday.'],['Linh','Could we ','clarify expectations',' before signing?'],['An','Let us ','reach consensus',' on the delivery date.'],['Linh','Then we can schedule a ','follow-up meeting',' next week.']]},
};
let toastTimer;

function showToast(message){const node=$('#toast');node.textContent=message;node.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove('show'),2600);}
function setView(view){$('#homeView').hidden=view!=='home';$('#lessonView').hidden=view!=='lesson';$('#quizView').hidden=view!=='quiz';window.scrollTo({top:0,behavior:'smooth'});}
function sayWord(word,audioUrl){
  const audio=$('#wordAudio');audio.pause();audio.removeAttribute('src');
  if(audioUrl){audio.src=audioUrl.startsWith('//')?`https:${audioUrl}`:audioUrl;audio.play().catch(()=>speakFallback(word));return;}
  speakFallback(word);
}
function speakFallback(word){if(!('speechSynthesis'in window)){showToast('Thiết bị chưa hỗ trợ phát âm.');return;}window.speechSynthesis.cancel();const speech=new SpeechSynthesisUtterance(word);speech.lang='en-US';speech.rate=.82;const voices=speechSynthesis.getVoices();speech.voice=voices.find(voice=>/^en(-|_)/i.test(voice.lang)&&/US|GB|UK/i.test(voice.lang))||voices.find(voice=>/^en/i.test(voice.lang))||null;speechSynthesis.speak(speech);}
function cardMarkup(word,index){return `<article class="vocab-card" data-word-index="${index}" tabindex="0" role="button" aria-label="Học từ ${escapeHtml(word.word)}"><div class="vocab-image" style="--image-bg:${escapeHtml(word.illustration_color)}"><span class="vocab-emoji">${escapeHtml(word.illustration)}</span><img class="vocab-photo" alt="Minh hoạ ${escapeHtml(word.word)}" loading="lazy" hidden></div><div class="vocab-content"><div class="word-line"><strong>${escapeHtml(word.word)}</strong><button class="sound-button" data-sound-index="${index}" aria-label="Nghe ${escapeHtml(word.word)}">◖))</button></div><div class="ipa">${escapeHtml(word.ipa)}</div><div class="meaning">${escapeHtml(word.meaning)}</div></div></article>`;}
function renderLessonGrid(){
  const query=state.lessonQuery.trim().toLowerCase();
  const filtered=state.lessons.filter(lesson=>lesson.level_code===state.level&&(!query||lesson.title.toLowerCase().includes(query)||lesson.words.some(word=>word.word.toLowerCase().includes(query))));
  const lessons=filtered.slice(0,state.visibleLessons);
  $('#lessonGrid').innerHTML=lessons.map((lesson,index)=>`<button class="lesson-tile" data-lesson-id="${lesson.id}"><span class="tile-art tile-art-${index%4}">${escapeHtml(lesson.topic_emoji)}</span><span class="tile-level">${escapeHtml(lesson.level_code)} <i>·</i> ${escapeHtml(lesson.level_title)}</span><b>${escapeHtml(lesson.title)}</b><span class="tile-description">${escapeHtml(lesson.description)}</span><span class="tile-bottom"><span>${lesson.words.length} từ <i>·</i> ${lesson.duration_minutes} phút</span><span class="tile-arrow">${state.completed.has(String(lesson.id))?'✓':'→'}</span></span></button>`).join('');
  $('#lessonGrid').querySelectorAll('[data-lesson-id]').forEach(button=>button.addEventListener('click',()=>openLesson(Number(button.dataset.lessonId))));
  $('#emptyLessonState').hidden=filtered.length>0;
  const more=$('#loadMoreLessons');more.hidden=filtered.length<=state.visibleLessons;more.innerHTML=`Xem thêm ${Math.min(18,filtered.length-state.visibleLessons)} bài <span>↓</span>`;
  $('#loadingState').hidden=true;
}
function renderHome(){
  $('#levelFilters').innerHTML=state.levels.map(level=>`<button class="level-filter ${state.level===level.code?'active':''}" data-level="${level.code}"><span>${escapeHtml(level.code)}</span>${escapeHtml(level.title)} · ${level.lesson_count}</button>`).join('');
  $('#levelFilters').querySelectorAll('[data-level]').forEach(button=>button.addEventListener('click',()=>{state.level=button.dataset.level;state.visibleLessons=18;localStorage.setItem('lingua-level',state.level);renderHome();}));
  $('#lessonCount').textContent=`${state.lessons.length.toLocaleString('vi-VN')} bài học · ${state.vocabularyCount.toLocaleString('vi-VN')} từ vựng`;
  const learned=getLearnedWords(state.level);
  const completedCount=state.lessons.filter(lesson=>lesson.level_code===state.level&&state.completed.has(String(lesson.id))).length;
  $('#levelTestTitle').textContent=`Kiểm tra từ đã học · ${state.level}`;
  $('#levelTestMeta').textContent=learned.length?`${learned.length.toLocaleString('vi-VN')} từ từ ${completedCount} bài đã hoàn thành.`:'Hoàn thành một bài học ở cấp độ này để mở bài kiểm tra.';
  $('#startLevelTest').disabled=learned.length<4;
  renderLessonGrid();
}
function isPlaceholderMeaning(meaning){return !meaning||meaning==='Mở bài để tra nghĩa tiếng Việt';}
function getLearnedWords(levelCode){
  const words=new Map();
  for(const lesson of state.lessons){
    if(lesson.level_code!==levelCode||!state.completed.has(String(lesson.id)))continue;
    for(const word of lesson.words){
      const key=word.word.toLowerCase();
      const prior=words.get(key);
      const stored=state.translations.get(key);
      const online=state.online.get(key);
      const meaning=word.meaning&&!isPlaceholderMeaning(word.meaning)?word.meaning:stored||(!online?.then?online?.vietnameseMeaning:'')||'';
      if(!prior||isPlaceholderMeaning(prior.meaning)&&!isPlaceholderMeaning(meaning))words.set(key,{...word,meaning});
    }
  }
  return [...words.values()];
}
function buildThemedLessons(levels,existing,idStart){
  const levelByCode=new Map(levels.map(level=>[level.code,level]));
  const nextOrder=new Map(levels.map(level=>[level.code,existing.filter(lesson=>lesson.level_code===level.code).length+1]));
  let nextId=idStart;
  const colors=['#eaf3e7','#f4eee0','#e8eff2','#f1eaf1','#e9eef6','#e5f1ed'];
  return conversationTopics.map(topic=>{
    const level=levelByCode.get(topic.level);
    const order=nextOrder.get(topic.level);
    nextOrder.set(topic.level,order+1);
    const words=topic.items.split(';').map((item,index)=>{
      const [word,meaning,example,translation,illustration]=item.split('|');
      return {word,ipa:'',meaning,example,translation,illustration,illustration_color:colors[index%colors.length]};
    });
    return {id:nextId++,title:topic.title,description:topic.description,topic_emoji:topic.emoji,duration_minutes:15,level_code:topic.level,level_title:level.title,level_id:level.id,sort_order:order,words,dialogue:dialogueActivities[topic.title]};
  });
}
function renderDialogue(activity){
  const section=$('#dialogueExercise');
  section.hidden=!activity;
  $('#dialogueFeedback').textContent='';
  if(!activity){$('#dialogueLines').innerHTML='';return;}
  $('#dialogueDescription').textContent=activity.description;
  $('#dialogueLines').innerHTML=activity.lines.map(([speaker,before='',answer='',after=''])=>{
    const gap=answer?`<input class="dialogue-gap" type="text" data-answer="${escapeHtml(answer)}" aria-label="Điền phần còn thiếu trong câu của ${escapeHtml(speaker)}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="..." style="width:${Math.min(240,Math.max(72,answer.length*8+22))}px">`:'';
    return `<p class="dialogue-line"><b class="dialogue-speaker">${escapeHtml(speaker)}</b><span>${escapeHtml(before)}</span>${gap}<span>${escapeHtml(after)}</span></p>`;
  }).join('');
  $('#dialogueLines').querySelectorAll('[data-answer]').forEach(field=>{
    field.addEventListener('input',()=>{field.classList.remove('correct','incorrect');field.removeAttribute('aria-invalid');$('#dialogueFeedback').textContent='';});
    field.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();checkDialogueAnswers();}});
  });
}
function checkDialogueAnswers(){
  const fields=[...$('#dialogueLines').querySelectorAll('[data-answer]')];
  if(!fields.length)return;
  let correct=0;
  for(const field of fields){
    const normalize=value=>String(value).toLowerCase().trim().replace(/[.!?,:;]+$/g,'').replace(/\s+/g,' ');
    const isCorrect=normalize(field.value)===normalize(field.dataset.answer);
    field.classList.toggle('correct',isCorrect);field.classList.toggle('incorrect',!isCorrect);
    field.setAttribute('aria-invalid',String(!isCorrect));
    if(isCorrect)correct++;
  }
  $('#dialogueFeedback').textContent=correct===fields.length?`Tuyệt! Bạn đã điền đúng cả ${fields.length} chỗ trống.`:`Bạn đúng ${correct}/${fields.length}. Hãy sửa các ô màu hồng rồi kiểm tra lại.`;
}
function resetDialogueAnswers(){
  $('#dialogueLines').querySelectorAll('[data-answer]').forEach(field=>{field.value='';field.classList.remove('correct','incorrect');field.removeAttribute('aria-invalid');});
  $('#dialogueFeedback').textContent='';
  $('#dialogueLines').querySelector('[data-answer]')?.focus();
}
function shuffleItems(items){
  const result=[...items];
  for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
function meaningForWord(word){
  if(!isPlaceholderMeaning(word.meaning))return word.meaning;
  const key=word.word.toLowerCase();
  return state.translations.get(key)||state.online.get(key)?.vietnameseMeaning||'';
}
async function lookupQuizWord(word){
  const key=word.word.toLowerCase();
  let cached=state.online.get(key);
  if(cached?.then){try{cached=await cached;}catch{cached=null;}}
  if(cached?.vietnameseMeaning||cached?.definition)return cached;
  try{
    const result=await api(`/api/word?word=${encodeURIComponent(word.word)}&translate=1`);
    state.online.set(key,result);saveWordTranslation(word.word,result.vietnameseMeaning);return result;
  }catch{return null;}
}
async function startLevelQuiz(levelCode=state.level){
  const pool=getLearnedWords(levelCode);
  if(pool.length<4){showToast('Hoàn thành ít nhất một bài học ở cấp độ này trước nhé.');return;}
  const selected=shuffleItems(pool).slice(0,Math.min(10,pool.length));
  state.quiz={level:levelCode,pool,questions:selected.map(word=>({word,meaning:meaningForWord(word),definition:'',options:[],answered:false})),index:0,score:0};
  $('#quizLevelLabel').textContent=`KIỂM TRA ${levelCode} · TỪ ĐÃ HỌC`;
  $('#quizLoading').hidden=false;$('#quizLoading').textContent='Đang chuẩn bị câu hỏi…';
  $('#quizPlaying').hidden=true;$('#quizResult').hidden=true;setView('quiz');
  let cursor=0;
  const needsLookup=state.quiz.questions.filter(question=>!question.meaning);
  await Promise.all(Array.from({length:Math.min(3,needsLookup.length)},async()=>{
    while(cursor<needsLookup.length){
      const question=needsLookup[cursor++];
      const result=await lookupQuizWord(question.word);
      question.meaning=result?.vietnameseMeaning||'';question.definition=result?.definition||'';
    }
  }));
  for(const question of state.quiz.questions){
    question.meaning=question.meaning||meaningForWord(question.word);
    const distractors=shuffleItems(pool.filter(item=>item.word.toLowerCase()!==question.word.word.toLowerCase())).slice(0,3).map(item=>item.word);
    question.options=shuffleItems([question.word.word,...distractors]);
    question.prompt=question.meaning||question.definition||'Nghe phát âm rồi chọn từ bạn đã học.';
    question.mode=question.meaning?'NGHĨA TIẾNG VIỆT':question.definition?'ĐỊNH NGHĨA TIẾNG ANH':'NGHE PHÁT ÂM';
  }
  $('#quizLoading').hidden=true;renderQuizQuestion();
}
function renderQuizQuestion(){
  const quiz=state.quiz;if(!quiz)return;
  const question=quiz.questions[quiz.index];
  $('#quizPlaying').hidden=false;$('#quizResult').hidden=true;
  $('#quizQuestionCounter').textContent=`${quiz.index+1} / ${quiz.questions.length}`;
  $('#quizScoreText').textContent=`Đúng: ${quiz.score}`;
  $('#quizProgressFill').style.width=`${Math.round(quiz.index/quiz.questions.length*100)}%`;
  $('#quizModeLabel').textContent=question.mode;$('#quizPrompt').textContent=question.prompt;
  $('#quizOptions').innerHTML=question.options.map((option,index)=>`<button class="quiz-option" data-option-index="${index}"><span>${String.fromCharCode(65+index)}</span><b>${escapeHtml(option)}</b></button>`).join('');
  $('#quizOptions').querySelectorAll('[data-option-index]').forEach(button=>button.addEventListener('click',()=>answerQuiz(Number(button.dataset.optionIndex))));
  $('#quizFeedback').textContent='';$('#quizNext').disabled=true;$('#quizNext').textContent='Chọn một đáp án';question.answered=false;
}
function answerQuiz(optionIndex){
  const quiz=state.quiz;if(!quiz)return;
  const question=quiz.questions[quiz.index];if(question.answered)return;
  question.answered=true;
  const selected=question.options[optionIndex];const correct=selected.toLowerCase()===question.word.word.toLowerCase();
  if(correct)quiz.score++;
  $('#quizOptions').querySelectorAll('[data-option-index]').forEach((button,index)=>{
    const option=question.options[index];
    if(option.toLowerCase()===question.word.word.toLowerCase())button.classList.add('correct');
    else if(index===optionIndex)button.classList.add('incorrect');
    button.disabled=true;
  });
  $('#quizScoreText').textContent=`Đúng: ${quiz.score}`;
  $('#quizFeedback').textContent=correct?'Chính xác!':`Chưa đúng. Đáp án là “${question.word.word}”.`;
  $('#quizNext').disabled=false;$('#quizNext').textContent=quiz.index===quiz.questions.length-1?'Xem kết quả':'Câu tiếp theo →';
}
function nextQuizQuestion(){
  if(!state.quiz)return;
  state.quiz.index++;
  if(state.quiz.index<state.quiz.questions.length){renderQuizQuestion();return;}
  const quiz=state.quiz,total=quiz.questions.length,percent=quiz.score/total;
  $('#quizPlaying').hidden=true;$('#quizResult').hidden=false;$('#quizProgressFill').style.width='100%';
  $('#quizResultScore').textContent=`${quiz.score} / ${total}`;
  $('#quizResultArt').textContent=percent===1?'🏆':percent>=.7?'🌟':'🌱';
  $('#quizResultMessage').textContent=percent===1?'Hoàn hảo! Bạn nhớ rất chắc các từ đã học.':percent>=.7?'Làm tốt lắm! Hãy ôn lại những từ còn nhầm.':'Bạn đang tiến bộ. Học lại các từ rồi thử lần nữa nhé.';
}
function speakQuizQuestion(){
  const question=state.quiz?.questions[state.quiz.index];if(!question)return;
  const result=state.online.get(question.word.word.toLowerCase());
  if(result&&!result.then)sayWord(question.word.word,result.audioUrl);else speakFallback(question.word.word);
}
function buildSupplementalLessons(words,levels,existing,idSeed=existing){
  const plan=[['A1',1000],['A2',1500],['B1',1700],['B2',1700],['C1',1700],['C2',1660]];
  const levelByCode=new Map(levels.map(level=>[level.code,level]));
  const icons={A1:'🔤',A2:'🗣️',B1:'📚',B2:'🌱',C1:'🔎',C2:'✨'};
  const colors=['#eaf3e7','#f4eee0','#e8eff2','#f1eaf1','#e9eef6','#e5f1ed'];
  let nextId=Math.max(...idSeed.map(lesson=>lesson.id))+1;
  let cursor=0;
  const additions=[];
  for(const [code,count] of plan){
    const level=levelByCode.get(code);
    const levelWords=words.slice(cursor,cursor+count);
    const firstOrder=existing.filter(lesson=>lesson.level_code===code).length+1;
    for(let start=0;start<levelWords.length;start+=10){
      const group=levelWords.slice(start,start+10);
      if(group.length!==10)continue;
      const groupNumber=firstOrder+start/10;
      const vocab=group.map((word,index)=>({
        word,ipa:'',meaning:'Mở bài để tra nghĩa tiếng Việt',
        example:`Listen to the pronunciation of “${word}”.`,
        translation:`Nghe cách phát âm của từ “${word}”.`,
        illustration:'🔤',illustration_color:colors[index%colors.length],
      }));
      additions.push({
        id:nextId++,title:`Bộ từ ${String(groupNumber).padStart(3,'0')}`,
        description:'10 từ theo tần suất sử dụng. Mở bài để tra nghĩa, xem phiên âm, nghe đọc và tìm hình minh hoạ.',
        topic_emoji:icons[code],duration_minutes:12,level_code:code,
        level_title:level.title,level_id:level.id,sort_order:groupNumber,words:vocab,
      });
    }
    cursor+=count;
  }
  return additions;
}
async function loadHome(){
  const [curriculumResponse,bankResponse]=await Promise.all([fetch('/curriculum.json',{cache:'no-cache'}),fetch('/word-bank.json',{cache:'no-cache'})]);
  if(!curriculumResponse.ok||!bankResponse.ok)throw new Error('Không tải được nội dung bài học.');
  const [data,bank]=await Promise.all([curriculumResponse.json(),bankResponse.json()]);
  state.levels=data.levels;
  const generatedCount=Math.floor(bank.words.length/10);
  const themedStart=Math.max(...data.lessons.map(lesson=>lesson.id))+generatedCount+1;
  const themed=buildThemedLessons(state.levels,data.lessons,themedStart);
  const expanded=data.lessons.concat(themed);
  state.lessons=[...expanded,...buildSupplementalLessons(bank.words,state.levels,expanded,data.lessons)];
  state.vocabularyCount=new Set(state.lessons.flatMap(lesson=>lesson.words.map(word=>word.word.toLowerCase()))).size;
  state.levels=state.levels.map(level=>({...level,lesson_count:state.lessons.filter(lesson=>lesson.level_id===level.id).length,word_count:state.lessons.filter(lesson=>lesson.level_id===level.id).reduce((n,lesson)=>n+lesson.words.length,0)}));
  try{state.translations=new Map(Object.entries(JSON.parse(localStorage.getItem('lingua-word-translations')||'{}')));}catch{state.translations=new Map();}
  try{state.completed=new Set(JSON.parse(localStorage.getItem('lingua-completed-lessons')||'[]').map(String));}catch{state.completed=new Set();}
  const saved=localStorage.getItem('lingua-level');if(state.levels.some(level=>level.code===saved))state.level=saved;
  renderHome();
}
async function openLesson(id){
  try{
    const lesson=state.lessons.find(item=>item.id===id);if(!lesson)throw new Error('Không tìm thấy bài học.');state.lesson=lesson;state.words=lesson.words.map((word,index)=>({...word,id:`${lesson.id}-${index}`}));state.studied=new Set();
    $('#lessonLevel').textContent=`${state.lesson.level_code} · ${state.lesson.level_title.toUpperCase()}`;
    $('#lessonDuration').textContent=`◷ ${state.lesson.duration_minutes} phút`;
    $('#lessonTitle').textContent=state.lesson.title;$('#lessonDescription').textContent=state.lesson.description;
    $('#lessonIntroArt').textContent=state.lesson.topic_emoji;$('#lessonWordCount').textContent=state.words.length;
    renderDialogue(lesson.dialogue);
    const complete=state.completed.has(String(id));$('#lessonProgressText').textContent=complete?'Đã hoàn thành':'Bài học gồm 10–15 từ';$('#lessonProgressBar').style.width=complete?'100%':'0%';
    $('#lessonWords').innerHTML=state.words.map(cardMarkup).join('');
    $('#lessonWords').querySelectorAll('.vocab-card').forEach(card=>{
      card.addEventListener('click',event=>{if(event.target.closest('.sound-button'))return;openStudyWord(Number(card.dataset.wordIndex));});
      card.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openStudyWord(Number(card.dataset.wordIndex));}});
    });
    $('#lessonWords').querySelectorAll('.sound-button').forEach(button=>button.addEventListener('click',event=>{event.stopPropagation();const index=Number(button.dataset.soundIndex);const word=state.words[index];const cached=getImageResult(word);if(cached&&!cached.then)sayWord(word.word,cached.audioUrl);else{speakFallback(word.word);requestOnline(word,index);}}));
    if(state.imageObserver)state.imageObserver.disconnect();
    if('IntersectionObserver'in window){state.imageObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){const card=entry.target;const index=Number(card.dataset.wordIndex);requestOnline(state.words[index],index);state.imageObserver.unobserve(card);}}),{rootMargin:'250px'});$('#lessonWords').querySelectorAll('.vocab-card').forEach(card=>state.imageObserver.observe(card));}
    else state.words.forEach((word,index)=>requestOnline(word,index));
    setView('lesson');
  }catch(error){showToast(error.message);}
}
function getImageResult(word){return state.online.get(word.word.toLowerCase())||null;}
function saveWordTranslation(word,meaning){
  if(!meaning)return;
  state.translations.set(word.toLowerCase(),meaning);
  try{localStorage.setItem('lingua-word-translations',JSON.stringify(Object.fromEntries(state.translations)));}catch{}
}
function requestOnline(word,index){
  const key=word.word.toLowerCase();if(state.online.has(key)){const existing=state.online.get(key);if(existing&&!existing.then)applyOnline(word,index,existing);return existing;}
  const promise=new Promise(resolve=>{state.requestQueue.push(async()=>{try{const result=await api(`/api/word?word=${encodeURIComponent(word.word)}&translate=1`);state.online.set(key,result);saveWordTranslation(word.word,result.vietnameseMeaning);applyOnline(word,index,result);resolve(result);}catch{resolve(null);}});});
  state.online.set(key,promise);pumpOnlineQueue();return promise;
}
function pumpOnlineQueue(){while(state.activeRequests<3&&state.requestQueue.length){state.activeRequests++;const request=state.requestQueue.shift();request().finally(()=>{state.activeRequests--;pumpOnlineQueue();});}}
function applyOnline(word,index,result){
  if(!result||state.words[index]?.id!==word.id)return;const card=$(`#lessonWords [data-word-index="${index}"]`);if(!card)return;
  if(result.imageUrl){const image=card.querySelector('.vocab-photo');image.src=result.imageUrl;image.onload=()=>{image.hidden=false;card.querySelector('.vocab-emoji').hidden=true;};image.onerror=()=>{image.hidden=true;};if(result.imagePage&&!card.querySelector('.image-attribution')){const credit=document.createElement('a');credit.className='image-attribution';credit.href=result.imagePage;credit.target='_blank';credit.rel='noreferrer';credit.textContent=`${result.attribution||'Wikimedia'} · ${result.license||'license'}`;credit.addEventListener('click',event=>event.stopPropagation());card.querySelector('.vocab-image').append(credit);}}
  const ipa=card.querySelector('.ipa');if(result.phonetic)ipa.textContent=result.phonetic;
  if(result.vietnameseMeaning){const meaning=card.querySelector('.meaning');if(meaning)meaning.textContent=result.vietnameseMeaning;}
  card.dataset.online='true';
}
async function openStudyWord(index){
  state.wordIndex=index;const word=state.words[index];state.studied.add(index);renderStudyProgress();
  $('#studyLessonName').textContent=state.lesson.title;$('#studyWord').textContent=word.word;$('#studyMeaning').textContent=word.meaning;
  $('#studyIpa').textContent=word.ipa;$('#studyPartOfSpeech').textContent='';$('#studyDefinition').hidden=true;
  $('#studyExample').innerHTML=`${escapeHtml(word.example)}<span>${escapeHtml(word.translation)}</span>`;
  $('#studyEmoji').textContent=word.illustration;$('#studyEmoji').hidden=false;$('#studyPhoto').hidden=true;$('#imageCredit').hidden=true;$('#onlineBadge').hidden=true;
  const prior=getImageResult(word);if(prior&&!prior.then)applyStudyOnline(prior);
  const button=$('#nextWord');button.innerHTML=state.studied.size===state.words.length?'Hoàn thành buổi học <span>✓</span>':'Từ tiếp theo <span>→</span>';
  $('#studyDialog').showModal();
  const result=await requestOnline(word,index);if(result&&state.wordIndex===index)applyStudyOnline(result);
}
function applyStudyOnline(result){
  if(result.phonetic)$('#studyIpa').textContent=result.phonetic;
  if(result.vietnameseMeaning)$('#studyMeaning').textContent=result.vietnameseMeaning;
  if(result.example)$('#studyExample').innerHTML=`${escapeHtml(result.example)}${result.vietnameseExample?`<span>${escapeHtml(result.vietnameseExample)}</span>`:''}`;
  if(result.partOfSpeech)$('#studyPartOfSpeech').textContent=`· ${result.partOfSpeech}`;
  if(result.definition){$('#studyDefinition').hidden=false;$('#studyDefinition').textContent=result.definition;$('#onlineBadge').hidden=false;}
  if(result.imageUrl){const image=$('#studyPhoto');image.src=result.imageUrl;image.onload=()=>{if(state.words[state.wordIndex]?.word.toLowerCase()===result.word){$('#studyEmoji').hidden=true;image.hidden=false;}};}
  if(result.imagePage){$('#imageCredit').hidden=false;const license=result.license?` · ${result.license}`:'';const artist=result.attribution?` · ${result.attribution}`:'';$('#imageCredit').innerHTML=`Ảnh: <a href="${escapeHtml(result.imagePage)}" target="_blank" rel="noreferrer">${escapeHtml(result.imageTitle||'Wikimedia Commons')}</a>${escapeHtml(artist+license)}`;}
}
function renderStudyProgress(){
  const count=state.words.length,completed=state.studied.size;$('#studyStep').textContent=`${completed} / ${count}`;$('#studyProgressBar').style.width=`${Math.round(completed/count*100)}%`;
  $('#lessonProgressText').textContent=`Đã xem ${completed}/${count} từ`;$('#lessonProgressBar').style.width=`${Math.round(completed/count*100)}%`;
  if(completed===count)$('#nextWord').innerHTML='Hoàn thành buổi học <span>✓</span>';
}
async function nextStudyAction(){
  const completed=state.studied.size;
  if(completed===state.words.length){
    try{state.completed.add(String(state.lesson.id));localStorage.setItem('lingua-completed-lessons',JSON.stringify([...state.completed]));$('#studyDialog').close();$('#lessonProgressText').textContent='Đã hoàn thành';$('#lessonProgressBar').style.width='100%';showToast('Hoàn thành buổi học! Giỏi lắm 👏');}
    catch(error){showToast(error.message);}return;
  }
  let next=(state.wordIndex+1)%state.words.length;while(state.studied.has(next))next=(next+1)%state.words.length;
  await openStudyWord(next);
}
$('#beginLesson').addEventListener('click',()=>openStudyWord(0));$('#beginLessonBottom').addEventListener('click',()=>openStudyWord(0));
$('#nextWord').addEventListener('click',nextStudyAction);
$('#previousWord').addEventListener('click',()=>{const previous=(state.wordIndex-1+state.words.length)%state.words.length;openStudyWord(previous);});
$('#speakWord').addEventListener('click',()=>{const word=state.words[state.wordIndex];const result=getImageResult(word);if(result&&!result.then)sayWord(word.word,result.audioUrl);else requestOnline(word,state.wordIndex).then(data=>sayWord(word.word,data?.audioUrl));});
$('#studyDialog').addEventListener('click',event=>{if(event.target===$('#studyDialog'))$('#studyDialog').close();});
$('#backToHome').addEventListener('click',()=>{setView('home');loadHome().catch(error=>showToast(error.message));});
$('#lessonSearch').addEventListener('input',event=>{state.lessonQuery=event.target.value;state.visibleLessons=18;renderLessonGrid();});
$('#loadMoreLessons').addEventListener('click',()=>{state.visibleLessons+=18;renderLessonGrid();});
$('#checkDialogue').addEventListener('click',checkDialogueAnswers);
$('#resetDialogue').addEventListener('click',resetDialogueAnswers);
$('#startLevelTest').addEventListener('click',()=>startLevelQuiz(state.level));
$('#backFromQuiz').addEventListener('click',()=>{setView('home');renderHome();});
$('#backToLessons').addEventListener('click',()=>{setView('home');renderHome();});
$('#retakeQuiz').addEventListener('click',()=>startLevelQuiz(state.quiz?.level||state.level));
$('#quizNext').addEventListener('click',nextQuizQuestion);
$('#quizSpeak').addEventListener('click',speakQuizQuestion);

$('#lookupForm').addEventListener('submit',async event=>{
  event.preventDefault();const word=$('#lookupInput').value.trim();if(!word)return;const button=$('#lookupButton');button.disabled=true;button.innerHTML='Đang tra…';$('#lookupResult').hidden=true;
  try{const result=await api(`/api/word?word=${encodeURIComponent(word)}&translate=1`);renderLookup(result);}
  catch(error){$('#lookupResult').hidden=false;$('#lookupResult').innerHTML=`<div class="lookup-error">${escapeHtml(error.message)}</div>`;}
  finally{button.disabled=false;button.innerHTML='Tra từ <span>→</span>';}
});
function renderLookup(result){
  const panel=$('#lookupResult');panel.hidden=false;panel.innerHTML=`<div class="lookup-result-art"><span class="lookup-result-emoji">🔎</span><img alt="Minh hoạ ${escapeHtml(result.word)}" hidden></div><div class="lookup-result-copy"><span class="lookup-word-label">TỪ ĐIỂN TRỰC TUYẾN ${result.partOfSpeech?`· ${escapeHtml(result.partOfSpeech)}`:''}</span><h3>${escapeHtml(result.word)} <button class="sound-button lookup-sound" aria-label="Nghe phát âm">◖))</button></h3><div class="lookup-ipa">${escapeHtml(result.phonetic||'')}</div><p>${escapeHtml(result.vietnameseMeaning||result.definition||'Đã tìm thấy từ trong từ điển.')}</p>${result.definition?`<small>${escapeHtml(result.definition)}</small>`:''}${result.example?`<small class="lookup-example">“${escapeHtml(result.example)}”</small>`:''}<div class="lookup-credit">Nguồn từ: ${escapeHtml(result.sourceName||'Free Dictionary API')} · ${result.imagePage?`Ảnh: <a href="${escapeHtml(result.imagePage)}" target="_blank" rel="noreferrer">${escapeHtml(result.attribution||'Wikimedia Commons')} · ${escapeHtml(result.license||'license')}</a>`:'Minh hoạ biểu tượng'}</div></div>`;
  panel.querySelector('.lookup-sound').addEventListener('click',()=>sayWord(result.word,result.audioUrl));if(result.imageUrl){const image=panel.querySelector('img');image.src=result.imageUrl;image.onload=()=>{image.hidden=false;panel.querySelector('.lookup-result-emoji').hidden=true;};}
  panel.scrollIntoView({behavior:'smooth',block:'nearest'});
}
$('#menuButton').addEventListener('click',()=>$('.main-nav').classList.toggle('open'));
$('.main-nav').querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{$('.main-nav').classList.remove('open');if($('#homeView').hidden)setView('home');}));
document.querySelectorAll('.brand,.header-cta').forEach(link=>link.addEventListener('click',()=>{if($('#homeView').hidden)setView('home');}));

loadHome().catch(error=>{$('#loadingState').textContent=`Không tải được lộ trình. ${error.message} Hãy chạy npm start rồi tải lại trang.`;});
