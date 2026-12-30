# VerseCast

Show Bible verses on a second screen while you control them from your own. Made for livestreams and recordings.

- **The whole Bible, offline**, in the King James (KJV) and Berean Standard (BSB) versions.
- **Line up the next verse** while the current one stays on screen.
- **Step through your verses** with the arrow keys or a clicker.
- **Text always fits.** Long passages shrink to stay inside the margins, and the preview matches the audience screen.
- **Your colors and font**, with nine fonts to choose from.
- **Nothing is lost on a reload.** Your verses and settings are saved in the browser.

## Getting started

You need [Node](https://nodejs.org) 22.13 or newer, 24, or 26.

```bash
npm install
npm run dev
```

Open the address it prints, usually [http://localhost:5173](http://localhost:5173).

## Usage

1. **Add a verse or a range.** Type something like `John 3:16`, `1 Sam 3:4` or `Ps 23:1-6` and press Enter. A range stays within one chapter, and one that is too long to read on a single slide is refused.
2. **Select a slide** to preview it. This never changes what the audience sees.
3. **Click Go live.** The audience window opens the first time. Drag it to your second screen and press F11 for fullscreen. If nothing opens, allow popups for the site.
4. **Press → or ←** to put the next or previous slide live. Page Down and Page Up work too, which is what most clickers send. The keys work in both windows, except while you are typing a verse.
5. **Reorder** by dragging a slide, or select its ↕ button and press ↑ or ↓.
6. **Use Blackout** to cut to black. The slide's **LIVE** marker changes to **HIDDEN**. Click it again to return, or put another slide live.
7. **Switch version** at any time. The live slide changes too. A verse the new version leaves out stays as it was.
8. **Adjust the look** with Font, Background, Text color, Max font, Padding and Show ref. Changes appear on the live slide immediately. Swap colors is a quick way to go from light to dark.

## Development

```bash
npm run lint
npm test                          # Unit tests
npm run test:e2e                  # Browser tests against the production build
npx playwright test --headed      # Same, but watch it happen
```

Browser tests use `/usr/bin/chromium`. Set `CHROMIUM_PATH` to use another one. Screenshots are saved in `test-results/`.

Good places to start reading:

| Path                           | What it does                                                |
| ------------------------------ | ----------------------------------------------------------- |
| `src/state.ts`                 | All app state, and every change that can be made to it      |
| `src/App.tsx`                  | The controller window                                       |
| `src/PresenterApp.tsx`         | The audience window                                         |
| `src/components/SlideView.tsx` | Draws a slide, for both the preview and the audience window |
| `src/utils/presenterBus.ts`    | Messages between the two windows                            |
| `src/bible/`                   | Reads references like `Ps 23:1-6` and looks them up         |

A few things to know before changing them:

- The controller owns all state. It sends the audience window a **full snapshot** over a `BroadcastChannel` on every change, and again whenever that window loads and says `INIT`. That is why reloading either window is safe.
- Slides are drawn on a fixed **1920x1080 canvas** that an SVG scales to fit the window. Windows that are not 16:9 get black bars.
- `index.html` and `presenter.html` are separate pages. Both must be listed in `vite.config.ts` or the build leaves one out.
- The audience window must **not** be opened with `noopener`. It would hide the window from the controller, and every Go live would open another one.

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

## Fonts

Atkinson Hyperlegible, EB Garamond, Montserrat, Nunito, Oswald and Source Serif are included, so they work offline and look the same on every computer. They come from [Google Fonts](https://fonts.google.com) under the SIL Open Font License, which is in `public/fonts/OFL.txt`. Sans serif, Serif and Monospace use whatever the computer has.

To add a font, make sure its license allows it, then:

1. Add the weight 600 `.woff2` file to `public/fonts`, and its copyright line to `OFL.txt`.
2. Add it to `src/fonts.css` and `src/fonts.ts`.
