A320 KNOWLEDGE — Version 2

Files
- index.html: English, mobile-first PWA interface
- questions.json: starter question bank
- manifest.webmanifest: home-screen app metadata
- sw.js: offline cache

Features
- Five separate manual collections: FCOM, FCTM, OM-A, OM-B A320 and OM-C
- Topic/system filters
- Practice mode with immediate right/wrong feedback
- Exam mode with timer and answers withheld until submission
- End-of-session score and answer review
- Manual reference / study note panel for each question
- Local progress and mistakes tracking
- Import/export question bank JSON

Important
This is a starter bank, not a complete or approved examination database. Questions are original study questions and the supporting notes are concise paraphrases. The app does not reproduce the manuals. Verify all operational information against the current controlled manuals and operator procedures. Do not use this app as an operational reference.

Deployment
Upload all files at the repository root and ensure GitHub Pages deploys branch main, folder /(root). After each update, refresh the website. If an older version remains on an iPhone, close the app fully and reload Safari; service-worker caches may take a moment to update.
