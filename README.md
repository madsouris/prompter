# prompter.

A voice-following teleprompter for the browser.

**[Open the live app](https://madsouris.github.io/prompter/)** · Chrome or another Chromium browser for voice follow.

Prompter keeps your script in the browser, breaks long copy into calm sentence-sized lines,
and moves the page as you speak. No account, no backend, no second screen.

## What it does

- **Voice-following scroll.** Chrome's speech recognition feeds a fuzzy aligner that tracks your place in the script and eases the active line to the eye line.
- **On-device when possible.** Chrome 139+ can run recognition locally after a one-time language-pack download. The prompter offers the install when Chrome's cloud speech service drops, and falls back to cloud otherwise.
- **Sentence-aware line breaks.** `Intl.Segmenter` splits paragraphs into sentences; overlong sentences break at clauses before a hard word limit.
- **A real typing surface.** Type, paste, drop a `.txt` file, import, export, clear with a confirmation step. Everything autosaves to `localStorage`.
- **Type that fits the room.** Serif, sans, and mono faces; size from 32–128px; weight from 300–800; line height, line length, alignment, and an eye line.
- **Liquid Glass controls.** Glisse surfaces, switches, sliders, segmented controls, toolbars, and the settings sheet sit over a marked, colourful backdrop. Light and dark stages are tuned separately, not inverted.
- **Made for the live moment.** Full screen, screen wake lock, mirrored text for beam-splitter rigs, elapsed time, progress, and keyboard transport.
- **Auto pace, or arrows only.** Auto pace is a visible toggle. Turn it off for a still script and use `↑` / `↓`; voice follow is only available while auto pace is on. When voice is off, auto pace scrolls at a settable WPM.

![Prompter running in dark mode](docs/prompter-dark.png)

## Browser support

| Area | Support |
| --- | --- |
| Voice follow | Chrome, Edge, and Chromium browsers with the Web Speech API |
| On-device voice | Chrome 139+ with an installed language pack; the app can download it |
| Auto pace, editor, themes, typography | All current browsers |
| Full screen, wake lock, clipboard | Chromium recommended; the app degrades gracefully |

Voice follow requires a secure context (`https://` or `localhost`) and microphone permission.

## Privacy, without hand-waving

Your script is stored in this browser with `localStorage`. There is no application server, no account,
no analytics, and no upload path for the script.

Voice follow uses Chrome's Web Speech API. When Chrome's on-device language pack is installed, audio is
processed locally. Otherwise Chrome may send microphone audio to its cloud speech-recognition service;
that is controlled by Chrome, not by Prompter. The in-app **Controls → Speech** panel shows which engine is
active and can download the on-device pack. Don't read the marketing line as “audio never leaves the
device,” because that would not be true.

## Run it

Requires Node 24+ and pnpm.

```bash
pnpm install
pnpm dev
```

Build a static bundle:

```bash
pnpm build
pnpm preview
```

Check it:

```bash
pnpm test        # parser + voice alignment
pnpm e2e         # Playwright, mocked speech recognition
pnpm lint
```

The Playwright suite uses the installed Chromium. In CI or on a new machine, run
`pnpm exec playwright install chromium` first.

## How voice following works

Every result from the speech API is normalized into a rolling tail of spoken words. The aligner runs a
local semi-global alignment against a window of roughly 240 script words around the current position.
Exact matches score highest; close spellings get partial credit; gaps and mismatches are penalized.
A distance penalty keeps repeated phrases from pulling the cursor far away. The best end position becomes
the new word, and the view eases to it at roughly 40% of the stage height.

Silence does not scroll. That is the point: the page waits for you.

Chrome's cloud service can be unavailable on some networks, regions, or long sessions. Open
**Controls → Speech** and download the on-device language pack once. Once installed, Prompter prefers
local recognition automatically and no longer depends on the cloud for that language.

### If the mic stops early

1. Open **Controls → Speech**. If it says *Downloadable*, press **Download language pack**. Keep the tab open while Chrome downloads it. Chrome does not expose a percentage; the app shows elapsed download time and the status flips from *Downloading* to *Ready* when it finishes. The English pack is typically on the order of 100 MB — the exact size is Chrome-managed and not exposed to the page.
2. Retry voice follow. The footer engine chip should now say **local**.
3. If the pack is unavailable for your language, switch to **auto pace** or change Chrome's language.
4. Make sure another tab is not holding the speech service. Chrome's cloud recognition is single-session.

### Known limits

- Heavy improvisation or reading far ahead can confuse any transcript aligner. Nudge a line, click the
  text, or restart.
- Number and symbol formatting is normalized, but recognition of unusual names will always vary.
- Speech recognition is a Chrome/Chromium feature. The rest of the app is not.
- Cloud recognition can drop on restricted networks. On-device recognition avoids that, but the language pack is a sizable one-time download.

## Keyboard

| Key | Action |
| --- | --- |
| `Space` | Play / pause |
| `↑` / `↓` | Previous / next line |
| `+` / `−` | Nudge font size |
| `F` | Full screen |
| `M` | Mirror text |
| `R` | Restart |
| `Esc` | Close controls or exit the prompter |

## Stack

React 19, TypeScript 7, Vite 8, Tailwind CSS 4, Glisse (Liquid Glass), Vitest, Playwright. Fonts are bundled locally
(Instrument Serif, Archivo, Newsreader, Spline Sans Mono) so the reading surface does not depend on a
font CDN.

## License

MIT. See [LICENSE](LICENSE).