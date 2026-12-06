# Blind Faith Bible Challenge

A host console for running **Blind Faith**, a church Christmas party game. One partner is blindfolded and turns the pages of a Bible while the other talks them to the right verse. The app handles team registration, a single-elimination bracket, the match timer, the scripture bank and a projector screen.

It runs entirely in the browser. There is no server and no account. Everything is saved in the browser's local storage.

**Live site: https://blind-faith.netlify.app**

The live site needs nothing installed. Open it in a browser, then follow [Running the event](#running-the-event). It needs an internet connection to load, so open the host and presentation windows before the event starts; windows that are already open keep working if the Wi-Fi drops. If the venue has no reliable internet, run it locally instead (below).

## Requirements

- [Node.js](https://nodejs.org/) 20.19 or newer (22 LTS recommended)
- A current version of Chrome, Edge, Firefox or Safari

## Run it locally

```bash
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173).

For the event itself, use the production build:

```bash
npm run build
npm run preview
```

`npm run preview` serves the built app at http://localhost:4173. It's served from your own computer, so it keeps working with Wi-Fi off.

> Open the app through `http://localhost`, not by double-clicking `dist/index.html`. Browsers block the app's scripts on `file://` pages.

## Deployment

The live site is hosted on [Netlify](https://www.netlify.com/) and redeploys automatically on every push to `main`. The build settings (`npm run build`, publish `dist`, Node 22) are in [netlify.toml](netlify.toml). The built `dist/` folder works on any other static host too, since the app uses hash URLs and needs no server-side routing.

## Running the event

1. **Settings**: set the event name, timer length and sounds, choose the console's Midnight or Snowy day look, and switch snowfall or the background music on or off. Music is off by default, plays a soft music-box Silent Night from the host computer and rests while the clock runs. The projector always uses Midnight. Animations switch off automatically on devices set to reduce motion.
2. **Scripture Bank**: check every verse against the Bibles the teams will use and mark it *verified*. The built-in verses are New International Version (NIV, 2011) text. If you saved a bank with an earlier version, its built-in KJV verses switch to the NIV automatically and need verifying again. Add or import your own if you use a different translation.
3. **Tournament Bracket**: register the duos. Arrange the first-round matchups (click two teams to swap them) or randomize them, then **Generate bracket**. Uneven numbers get byes, spread evenly through the bracket.
4. Click **Open presentation**, drag that window onto the projector and click **Fullscreen**. It updates automatically from the host window.
5. **Game Mechanics**: show the rules on the projector before the first match. The finals rules stay locked until both finalists are known.
6. **Game Arena**: for each match:
   - **Draw random** (or **Choose**) a scripture. Only the host sees it.
   - **Start** reveals the scripture on the projector and starts the clock. The Space bar also starts and pauses the timer.
   - **Declare winner** asks for confirmation, stops the clock and advances the team.
   - If nobody finds the verse, use **Reveal hint** (adds the hint extension to the clock) or **Next round** for a new scripture. The timer never picks a winner.
   - **Next match** loads the next pending match.
7. **Finals (Reverse Bible Challenge)**: the projector shows only the verse text. Award each round to the team that found it. Partners switch roles automatically each round, and the first team to the target score (2 by default) is the champion. Use **Reveal reference** when you want the audience to see where the verse is.

A result recorded by mistake can be corrected by clicking the match in the bracket. Any later results that depended on it are cleared, and you'll be warned which ones first.

## Data and backups

- Progress saves automatically after every action. Refreshing or closing the browser does not lose the tournament, even mid-countdown.
- **Settings → Export tournament progress** downloads a full backup, and **Restore from backup** loads one back.
- Data stays in the browser profile and at the address where it was created. The live site, `localhost:5173` and `localhost:4173` each keep their own separate data. To move a tournament between them, or to another computer, export a backup and restore it there.

### Scripture JSON format

**Import JSON** in the Scripture Bank accepts an array, or an object with a `scriptures` array (the same format **Export JSON** produces):

```json
[
  {
    "book": "Micah",
    "chapter": 5,
    "verse": 2,
    "text": "But you, Bethlehem Ephrathah, ...",
    "translation": "NIV",
    "difficulty": "intermediate",
    "stage": "elimination",
    "hint": "",
    "verified": true
  }
]
```

- `difficulty`: `easy`, `intermediate` or `difficult`
- `stage`: `elimination`, `semifinal`, `final` or `any`
- Duplicate references and rows with an unknown book are skipped, and a message reports how many.

## Project structure

```
src/
  lib/                 Logic with no React in it
    tournament.js      Bracket generation, byes, advancing winners, corrections
    timer.js           Timestamp-based countdown (stays accurate in background tabs)
    scriptures.js      Validation, random selection, import/export
    books.js           The 66 books, reference formatting, automatic hints
    game.js            App state shape and every host action
    screens.js         Decides which screen the projector shows
    sound.js           Synthesized sound effects (no audio files)
    music.js           Optional music-box carol (Silent Night, public domain), synthesized
  store.jsx            State provider: localStorage persistence and cross-window sync
  hooks.js             Timer engine (warnings, buzzer), theme, music, reduced motion, routing
  components/          Shared UI: bracket view, dialogs, forms
  pages/               Dashboard, Bracket, Arena, Scripture Bank, Mechanics, Settings, Presentation
```

The host and presentation windows sync through the browser's `storage` event. The presentation window is read-only, and sounds play from the host window.

## Scripture copyright

Scripture quotations taken from The Holy Bible, New International Version® NIV®. Copyright © 1973, 1978, 1984, 2011 by Biblica, Inc.™ Used by permission. All rights reserved worldwide.

Biblica allows up to 500 NIV verses to be quoted without written permission, as long as they don't make up a complete book of the Bible or 25% or more of the work. The built-in bank uses 23.
