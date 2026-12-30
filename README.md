# Scripture Slides

Pick a Bible verse (e.g., `John 1:1`) and present it as a **clean, fullscreen slide**.
Built with **Vite + React + TypeScript + Tailwind** and includes a **dual-screen presenter**: keep the controller on your work monitor, and push slides to a popup on the second screen (great for livestreams/recording).

---

## Features

- **The whole Bible, offline**: King James (KJV) and Berean Standard (BSB). Switch any time without changing what the audience sees.
- **Verse input**: type `Book Chapter:Verse` (e.g., `John 3:16`, `Ps 23:4`, `1 Sam 3:4`) and add it to your deck.
- **Verse ranges**: `Ps 23:1-6` puts all six verses on one slide.
- **Selected and live are separate**: line up the next verse while the current one stays on screen.
- **Popup presenter (dual-screen)**: a second window for your recording screen that updates instantly.
- **True preview**: the preview and the popup break lines in the same places at any window size.
- **Text that fits**: long verses shrink to stay inside the margins.
- **Arrow keys and clickers**: step through the deck live, from either window.
- **Your colors and font**: pick the background, the text color and one of nine fonts.
- **Reorder the deck**: drag slides into place, or move them with the keyboard.
- **Blackout**: cut to black and back without losing your place.
- **Survives reloads**: the deck, live verse and settings are saved in the browser.

---

## Project structure

```
src/
├─ App.tsx                    # Controller UI and wiring
├─ PresenterApp.tsx           # Popup UI
├─ main.tsx                   # Entry for index.html
├─ presenter-main.tsx         # Entry for presenter.html
├─ state.ts                   # All app state: reducer, defaults, loading a save
├─ fonts.ts, fonts.css        # Fonts to choose from
├─ components/
│  ├─ VerseInput.tsx          # "John 1:1" input + Add
│  ├─ SlideList.tsx           # Deck: select, delete, LIVE marker
│  └─ SlideView.tsx           # Draws a slide (used by the preview and the popup)
├─ bible/
│  ├─ parseReference.ts       # "John 1:1-5" -> {book, chapter, verse, lastVerse}
│  ├─ normalizeBook.ts        # Book names and short names (Jn -> John)
│  ├─ aliases.ts              # Short names
│  ├─ versions.ts             # List of Bible versions, and loading them
│  ├─ lookupVerse.ts          # Looks up a verse or range in a source
│  └─ sources/                # Local JSON source, plus a sketch of an API source
├─ hooks/
│  ├─ useStepKeys.ts          # Arrow keys and clickers, in both windows
│  └─ useVersion.ts           # Loads the chosen version for the controller
└─ utils/
   ├─ presenterBus.ts         # Controller to popup messages
   ├─ openPresenterPopup.ts   # Opens or finds the popup window
   └─ fitFontSize.ts          # Finds the largest font that fits
public/bibles/                # One file per Bible version
public/fonts/                 # Font files and their license
e2e/                          # Browser tests
```

---

## Getting started

```bash
npm install
npm run dev
```

Open the local URL Vite prints (usually [http://localhost:5173](http://localhost:5173)).

---

## Usage

1. **Add a verse or a range.** Type something like `John 1:1` or `Ps 23:1-6` and press Enter. A range stays within one chapter, and one that is too long to read on a single slide is refused.
2. **Select a slide** in the list to preview it. This never changes what the audience sees. Drag a slide to move it in the deck, or select its ↕ button and press ↑ or ↓.
3. **Click Go live.** The popup opens the first time. Drag it to your second screen and press F11 for fullscreen.
4. **Press → or ←** to put the next or previous slide live. Page Down and Page Up work too, which is what most clickers send. The keys work in both windows, except while you are typing a verse.
5. **Use Blackout** to cut to black. The slide's **LIVE** marker changes to **HIDDEN**. Click it again to return, or go live with another slide.
6. **Switch version** with the dropdown. The deck and the live slide both change right away. A verse the new version leaves out stays as it was.
7. **Adjust the look** with Font, Background, Text color, Max font, Padding and Show ref. Swap colors trades the background and text colors, which is a quick way to go from light to dark. Changes appear on the live slide immediately.

If nothing opens, allow popups for the site.

---

## Testing

```bash
npm test                          # Unit tests
npm run test:e2e                  # Browser tests against the production build
npx playwright test --headed      # Same, but watch it happen
```

Browser tests use `/usr/bin/chromium`. Set `CHROMIUM_PATH` to use another one. Screenshots are saved in `test-results/`.

---

## How it works

- The controller owns all state. It sends the popup a **full snapshot** over a `BroadcastChannel` on every change, and again whenever a popup loads and says `INIT`. That is why reloading either window is safe.
- Slides are drawn on a fixed **1920x1080 canvas** that an SVG scales to fit the window. Popups that are not 16:9 get black bars.
- `index.html` and `presenter.html` are separate pages. Both must be listed in `vite.config.ts` or the build leaves one out.
- The popup must **not** use `noopener`. It would hide the window from the controller, and every Go live would open another one.

---

## Bible versions

| Version | Source                                                                                                                           |
| ------- | -------------------------------------------------------------------------------------------------------------------------------- |
| KJV     | [farskipper/kjv](https://github.com/farskipper/kjv), checked against [eBible.org](https://ebible.org/details.php?id=eng-kjv2006) |
| BSB     | [Berean Bible](https://berean.bible/downloads.htm), 3rd printing                                                                 |

Both are in the public domain. Psalm titles, paragraph marks and the brackets around added words are removed.

To add a version, make sure its license allows it, then:

1. Add `public/bibles/<id>.json`, with the id in lower case, shaped like `{"John":{"3":{"16":"For God so loved..."}}}`. Use the same 66 book names as `kjv.json`.
2. Add one line to `VERSIONS` in `src/bible/versions.ts`.

`npm test` checks every file in that folder.

---

## Fonts

Atkinson Hyperlegible, EB Garamond, Montserrat, Nunito, Oswald and Source Serif are included, so they work offline and look the same on every computer. They come from [Google Fonts](https://fonts.google.com) under the SIL Open Font License, which is in `public/fonts/OFL.txt`. Sans serif, Serif and Monospace use whatever the computer has.

To add a font, make sure its license allows it, then:

1. Add the weight 600 `.woff2` file to `public/fonts`, and its copyright line to `OFL.txt`.
2. Add it to `src/fonts.css` and `src/fonts.ts`.
