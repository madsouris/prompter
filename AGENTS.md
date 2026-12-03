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

For E2E locally, use the installed Playwright Chromium. In CI or a fresh machine, run `pnpm exec playwright install chromium` first. If the installed Playwright build is out of date, macOS can use the local Chrome binary:

```bash
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" pnpm e2e
```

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
- `src/components/SettingsPanel.tsx` — live controls sheet built from Glisse's `Sheet`.
- `src/components/Privacy.tsx` — hash-routed privacy page at `#privacy`.
- `src/components/ui.tsx` — shared Glisse sliders, switches, and segmented controls.
- `src/hooks/useHashRoute.ts` — `#privacy` route state.
- `src/lib/browser.ts` — Chrome/Chromium detection for the hero support badge.
- `src/lib/script.ts` — sentence parsing and long-line splitting.
- `src/lib/align.ts` — fuzzy voice-to-script alignment.
- `src/hooks/useSpeechRecognition.ts` — microphone lifecycle, on-device install, speech status.
- `src/styles/` — layout CSS around the glass; `src/index.css` holds tokens, the backdrop, and page shell.

## Design system

- Green-tinted paper / ink palette with a lime-green primary accent, a rose-magenta complement, and teal/amber analogues, expressed through Glisse's Liquid Glass.
- Lime filled buttons use dark green text for contrast; destructive actions stay rose with white text.
- Instrument Serif for display, Archivo for UI, Newsreader and Spline Sans Mono for reading options.
- Use Glisse components (`Button`, `Switch`, `Slider`, `SegmentedControl`, `Toolbar`, `Glass`, `Sheet`, `Progress`) for controls and surfaces. Do not hand-roll buttons, toggles, sliders, drawers, blur, or `backdrop-filter`.
- Glass needs a backdrop: the studio renders `.app-backdrop` and the prompter renders `.prompter__backdrop`, both marked with `data-glisse-backdrop`.
- Theme glass with the `--lg-*` custom properties in `src/index.css`. Light/dark follows `data-theme` on `<html>`; do not add `dark:` overrides.
- Keep the editorial typography and asymmetric spacing. Rounded glass is intentional and replaces the old sharp-rule surfaces.
- Keep UI text at 10pt or larger. Prefer sentence case over all-caps labels, and keep secondary copy short enough to stay on one line where possible.
- Let Glisse segmented controls keep their intrinsic width. Do not stretch them into a full-width track or override `.lg-tab-face`.
- Respect `prefers-reduced-motion`; use the existing `--ease-out` tokens for layout motion and let Glisse handle its own accessibility preferences.
- Keep the main call to action at the end of the stage panel, full width, and in the UI face rather than the display face.
- Keep the two studio panels stretched to the same height on the two-column layout.

## Testing expectations

- Add unit coverage for parser/alignment behavior.
- Add or update Playwright coverage for new interaction paths: hero jump, manual mode, auto pace, voice recovery.
- Run `pnpm build`, `pnpm lint`, `pnpm test`, and `pnpm e2e` before shipping.

## Deployment

Static output in `dist/`; GitHub Pages workflow deploys `main`. Do not add server runtime dependencies.
