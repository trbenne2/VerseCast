# Scripture Slides

Pick a Bible verse (e.g., `John 1:1`) and present it as a **clean, fullscreen slide**.
Built with **Vite + React + TypeScript + Tailwind** and includes a **dual-screen presenter**: keep the controller on your work monitor, and push slides to a popup on the second screen (great for livestreams/recording).

---

## Features

- **Verse input** — type `Book Chapter:Verse` (e.g., `John 3:16`, `Ps 23:4`) and add to your deck.
- **Live preview** — see a preview card as you build your set.
- **Fullscreen presenter** — an in-app full screen mode.
- **Popup presenter (dual-screen)** — opens a second window you can place on your recording screen; updates instantly via `BroadcastChannel`.
- **Look & feel controls** — dark/light theme, font size slider, padding toggle, “show reference” toggle.
- **Keyboard** — Arrow keys/Space in presenter mode to step through (if using the in-app fullscreen).

---

## Project structure

```
src/
├─ app/
│  └─ App.tsx                # Controller (main UI and wiring)
├─ components/
│  ├─ VerseInput.tsx         # “John 1:1” input + Add
│  ├─ SlideList.tsx          # Deck list + delete (reorder later)
│  ├─ SlidePreview.tsx       # On-page preview card
│  └─ Presenter.tsx          # Optional in-app fullscreen presenter
├─ hooks/
│  └─ useFullscreen.ts       # Enter/exit Fullscreen API
├─ bible/
│  ├─ parseReference.ts      # "Book C:V" → {book, chapter, verse}
│  ├─ normalizeBook.ts       # Alias handling (Jn→John, Ps→Psalm)
│  ├─ lookupVerse.ts         # Lookup a verse in a source
│  ├─ aliases.ts             # Book aliases
│  ├─ types.ts               # Types
│  └─ sources/
│     ├─ LocalBibleSource.ts # Local JSON source (KJV sample)
│     └─ ApiBibleSource.ts   # (future) API source
├─ data/
│  └─ kjv-sample.json        # Tiny KJV sample (public domain)
├─ styles/
│  └─ index.css              # Tailwind entry
├─ utils/
│  ├─ presenterBus.ts        # BroadcastChannel typings/helpers
│  └─ openPresenterPopup.ts  # Opens the popup window
├─ presenter-main.tsx        # React entry for popup presenter page
└─ main.tsx                  # App bootstrap
presenter.html               # Dedicated page for popup presenter
```

---

## Getting started

```bash
# 1) Install
npm install

# 2) Start dev server
npm run dev
```

Open the local URL Vite prints (usually [http://localhost:5173](http://localhost:5173)).

---

## Usage

1. **Add a verse**
   In the input, type something like `John 1:1` or `Ps 23:4` and press Enter / click **Add**.
2. **Adjust appearance**
   Use the controls at the top: **Dark/Light**, **Font** slider, **Padding**, **Show ref**.
3. **Present (single-screen)**
   Click the in-app **Present** (if you keep the `Presenter` component).
4. **Present (dual-screen)**
   Click **Present (Popup)**. A second window opens at `/presenter.html`.
   - Drag that window to your **recording/livestream screen**.
   - Use **Blackout** to cut to black during transitions.
   - Change appearance in the controller; the popup updates live.

5. **Switch slides**
   Select a slide in the list and click **Present (Popup)** again to “cut” that slide to program.

> The popup uses a **BroadcastChannel** to receive updates, with a simple handshake + queue to avoid race conditions on first load.

---

## How it works

### Controller vs Presenter

- **Controller** (`src/app/App.tsx`):
  - Manages the deck (slides), appearance options, and buttons.
  - When you click **Present (Popup)**, it **ensures** the popup exists, then sends a `SET_PROGRAM` message with `{ text, verseRef, version }`.
  - It also sends **THEME**, **FONT**, **PADDING**, and **SHOW_REF** messages when you change controls.

- **Popup Presenter** (`presenter.html` + `src/presenter-main.tsx`):
  - A separate Vite page that boots a tiny React app.
  - Subscribes to the same **BroadcastChannel** (`"scripture-presenter"`).
  - On startup, immediately posts `{ type: "INIT", ready: true }` so the controller knows it’s ready.
  - Renders the current state (text, ref, version, appearance), or a **black frame** on blackout.

### Why a dedicated page (not document.write)?

- It’s **more reliable** across browsers and avoids deprecated APIs.
- Keeps a **same-origin** document with a real JS bundle (no CSP or inline script headaches).
- Vite supports **multi-page** apps out of the box: `index.html` and `presenter.html` are both entry points.

---

## Configuration

- **BroadcastChannel name**: defined in `src/utils/presenterBus.ts`. Make sure it matches in `presenter-main.tsx`.
- **Popup features**: configured in `src/utils/openPresenterPopup.ts`. We use `noopener` (not `noreferrer`) so the handle isn’t `null`.
- **Bible source**: currently `LocalBibleSource` with `kjv-sample.json`.
  - To expand offline: add a full KJV JSON and point the source at it.
  - To use an API: implement `ApiBibleSource` to satisfy the `BibleSource` interface (you’ll change lookup calls to be async).

---

## Roadmap

- **Verse ranges**: `John 1:1–5` -> combine verses.
- **Drag-to-reorder** deck.
- **Themes**: serif/sans, background images, color presets, safe-area presets.
- **Export**: PNG/PDF of the current slide.
- **Multi-translation**: maintain `textByVersion` on each slide and add “switcher” hotkeys (`1` for KJV, `2` for NIV, etc.).
