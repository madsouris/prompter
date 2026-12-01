# AGENTS.md

Guidance for coding agents working on Prompter.

## Product

Prompter is a voice-following, browser-native teleprompter. A user pastes a script, chooses automatic pacing, and reads in full screen while the page follows their voice or a fixed WPM. The app is static and has no application server.

## Commands

```bash
pnpm install
pnpm dev
pnpm build       # tsc -b && vite build
pnpm lint        # oxlint
pnpm test        # parser + voice alignment
pnpm e2e         # Playwright; requires a Chromium install
```

For E2E locally, use the installed Playwright Chromium. In CI or a fresh machine, run `pnpm exec playwright install chromium` first.

## Hard constraints

- No server code. Everything must work as a static Vite build.
- Scripts live in `localStorage`; never add analytics or upload paths for them.
- Prefer browser APIs: Web Speech API (on-device when available), Fullscreen, Wake Lock, Clipboard, `Intl.Segmenter`.
- Voice is Chrome/Chromium-only. Auto pace and manual reading must work as fallbacks.
- On-device speech uses `SpeechRecognition.available()` / `install()` and `processLocally`. Cloud recognition may send audio to Chrome's speech service; do not claim otherwise in UI copy.

## Pacing model

- `settings.autoPace` is the master switch for automatic movement.
- `autoPace: false` means manual mode: the script does not move; arrow keys move between lines.
- When auto pace is on and the mic is available, `settings.voiceFollow` selects voice follow.
- With voice follow off, auto pace scrolls at `settings.autoScrollWpm`.
- In manual mode the play button is disabled and the footer reads `Manual / Arrows ↑↓`.

## Architecture

- `src/App.tsx` — persisted studio state, theme, import/export, launch/exit flow.
- `src/components/Studio.tsx` — hero, editor, stage preview, typography and pace controls.
- `src/components/Prompter.tsx` — full-screen scroller, mode state, transport, teleprompter UI.
- `src/components/SettingsPanel.tsx` — live controls drawer.
- `src/lib/script.ts` — sentence parsing and long-line splitting.
- `src/lib/align.ts` — fuzzy voice-to-script alignment.
- `src/hooks/useSpeechRecognition.ts` — microphone lifecycle, on-device install, speech status.
- `src/styles/` — hand-crafted component CSS; `src/index.css` holds tokens and page shell.

## Design system

- Warm paper / ink palette with a single vermillion signal accent. No pure black or white.
- Instrument Serif for display, Archivo for UI, Newsreader and Spline Sans Mono for reading options.
- Sharp 1px rules, tiny uppercase labels, asymmetric editorial spacing. Avoid rounded card grids, glassmorphism, and generic gradients.
- Respect `prefers-reduced-motion`; use the existing `--ease-out` tokens.
- Keep the main call to action at the end of the stage panel and full width.

## Testing expectations

- Add unit coverage for parser/alignment behavior.
- Add or update Playwright coverage for new interaction paths: hero jump, manual mode, auto pace, voice recovery.
- Run `pnpm build`, `pnpm lint`, `pnpm test`, and `pnpm e2e` before shipping.

## Deployment

Static output in `dist/`; GitHub Pages workflow deploys `main`. Do not add server runtime dependencies.
