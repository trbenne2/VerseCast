# Scripture Slides

Pick a Bible verse (e.g., `John 1:1`) and present it as a **clean, fullscreen slide**.
Built with **Vite + React + TypeScript + Tailwind** and includes a **dual-screen presenter**: keep the controller on your work monitor, and push slides to a popup on the second screen (great for livestreams/recording).

---

## Features

- **Verse input**: type `Book Chapter:Verse` (e.g., `John 3:16`, `Ps 23:4`, `1 Sam 3:4`) and add it to your deck.
- **Selected and live are separate**: line up the next verse while the current one stays on screen.
- **Popup presenter (dual-screen)**: a second window for your recording screen that updates instantly.
- **True preview**: the preview and the popup break lines in the same places at any window size.
- **Text that fits**: long verses shrink to stay inside the margins.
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
├─ components/
│  ├─ VerseInput.tsx          # "John 1:1" input + Add
│  ├─ SlideList.tsx           # Deck: select, delete, LIVE marker
│  └─ SlideView.tsx           # Draws a slide (used by the preview and the popup)
├─ bible/
│  ├─ parseReference.ts       # "Book C:V" -> {book, chapter, verse}
│  ├─ normalizeBook.ts        # Book names and short names (Jn -> John)
│  ├─ aliases.ts              # Short names
│  ├─ lookupVerse.ts          # Looks up a verse in a source
│  └─ sources/                # Local JSON source, plus a sketch of an API source
├─ data/kjv-sample.json       # Tiny KJV sample (public domain)
└─ utils/
   ├─ presenterBus.ts         # Controller to popup messages
   ├─ openPresenterPopup.ts   # Opens or finds the popup window
   └─ fitFontSize.ts          # Finds the largest font that fits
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

1. **Add a verse.** Type something like `John 1:1` or `Ps 23:4` and press Enter.
2. **Select a slide** in the list to preview it. This never changes what the audience sees.
3. **Click Go live.** The popup opens the first time. Drag it to your second screen and press F11 for fullscreen.
4. **Use Blackout** to cut to black. The slide's **LIVE** marker changes to **HIDDEN**. Click it again to return, or go live with another slide.
5. **Adjust the look** with Dark/Light, Max font, Padding and Show ref. Changes appear on the live slide immediately.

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

To add more verses, extend `src/data/kjv-sample.json` or point `LocalBibleSource` at a bigger file of the same shape.

---

## Roadmap

- **Full KJV text**
- **Verse ranges**: `John 1:1-5`
- **Arrow keys** to step through the deck live
- **Drag-to-reorder** deck
- **Themes**: fonts, background images, color presets
- **More translations**
