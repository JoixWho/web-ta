# Lingua

Lingua is a free, Vietnamese-first English learning website. Open it and start a lesson without registering. It has six suggested levels, more than 1,000 lessons, more than 10,000 vocabulary entries, and 10 words per session.

## Run locally

Requires Node.js 18 or newer. There are no npm dependencies.

```sh
npm start
```

Open [http://localhost:3000](http://localhost:3000). For automatic restarts during development, run `npm run dev`.

## Online sources

- Lesson screens look up English definitions, IPA, example sentences, and recorded pronunciations from the [Free Dictionary API](https://dictionaryapi.dev/).
- The app searches [Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons:API) for matching illustrations and displays a source/credit link. Emoji illustrations remain as a quick fallback if a search has no matching image.
- Lesson word enrichment and dictionary search use [MyMemory](https://mymemory.translated.net/doc/spec.php) for English-to-Vietnamese translations. MyMemory lists a 5,000-character daily limit for anonymous requests.
- The extended vocabulary bank is based on the [Google 10,000 English word list](https://github.com/first20hours/google-10000-english), ordered by frequency from the Google Web Trillion Word Corpus. Its repository states that educational, personal, and research use is permitted; commercial use requires separate licensing.
- The backend keeps online lookups in memory for six hours; it does not write a database or cache words to disk. Progress is saved only in this browser's local storage. Clearing browser storage resets that progress.

`curriculum.json` contains 108 curated lesson outlines. The site adds 14 scenario-based lessons for everyday and workplace communication, each with a dialogue gap-fill exercise, then groups the 9,260 additional headwords in `word-bank.json` into 926 more 10-word lessons. The frequency lessons are sorted into six suggested bands, so the extended levels are a study path rather than an official CEFR classification. Meanings, IPA, recorded pronunciations, and Wikimedia illustrations are fetched as learners open a lesson. If a provider is unavailable, the lesson keeps its word and a book/letter emoji, and pronunciation uses the browser's English speech voice.

After completing lessons, learners can start a 10-question multiple-choice vocabulary test for that level. Completed lesson IDs and word translations are stored in the browser's local storage, so tests use that browser's learning progress without an account or database.
