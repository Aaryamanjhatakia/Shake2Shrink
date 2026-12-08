# Shake to Shrink

A functional web prototype for an HCI project exploring gesture-activated one-handed smartphone typing.

Type on the custom keyboard, shake the phone to shrink it toward your selected hand, and shake again to restore full width.

## Status

The React + TypeScript + Vite prototype now has a mobile-first dark notes interface, an edge-to-edge keyboard, and a modal settings panel. The original shake detector and cooldown are preserved. The project owner confirmed the prototype worked on their phone over HTTPS before hold-to-delete and saved preferences were added. No participant study has been conducted.

## Features

- Custom QWERTY keyboard with shift, numbers, punctuation, space, return, and backspace
- Edge-to-edge full-width mobile keyboard and left/right compact modes with a restore arrow
- Manual left/right hand preference
- Adjustable compact width and shake threshold
- Motion permission handling and sensor diagnostics
- Short cooldown between shake-triggered switches

## Development

Use Node.js 22.13+ on the Node 22 line, Node 24, or Node 26 and newer. Open this folder in VS Code, then run:

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite. Source files live in `src/`; Vite reloads the page as you edit them.

```powershell
npm run typecheck    # Strict TypeScript checks
npm test             # Component and synthetic motion regression tests
npm run build        # Type-check and generate the production site in dist/
npm run preview      # Serve the production build locally
npm run format       # Format source and configuration
```

`dist/` is now generated output, not source. Do not edit it. Deploy its contents to an HTTPS static host after running `npm run build`. Relative asset paths support hosting under a repository subdirectory. Hosting is not configured in this repository.

Motion testing on a phone requires HTTPS. An HTTP LAN address or local file is not a substitute. The development and preview servers are for local checks; use an HTTPS deployment for physical-phone testing.

## Architecture

- `src/App.tsx`: page composition and shared layout/settings state
- `src/components/`: keyboard, settings, typing area, and motion status
- `src/hooks/useKeyboard.ts`: text entry and physical keyboard events
- `src/hooks/useMotion.ts`: permission handling, sensor subscription, status, and lifecycle cleanup
- `src/motion/shakeDetector.ts`: gravity filtering, two-peak detection, and cooldown
- `src/styles.css`: existing responsive layout and reduced-motion styling
- `src/**/*.test.tsx` and `src/**/*.test.ts`: migration regression checks
- `index.html`, `vite.config.ts`, `tsconfig.json`: entry point and tooling

React owns the UI and its state. Sensor listeners and timers are cleaned up when paused or unmounted. Text stays in memory and keyboard preferences use local browser storage; there is no backend or evaluation logging.

## Phone test

1. Open the deployed HTTPS page directly in your mobile browser.
2. Tap Enable motion and grant motion access if requested.
3. Confirm the page reports motion is active.
4. Type using the custom keyboard.
5. Give the phone a short gentle shake; verify compact mode.
6. Wait about two seconds and shake again; verify full width.
7. Open Settings, test both hands and adjust sensitivity if needed. Confirm the note survives opening/closing Settings.
8. Use the arrow beside the compact keyboard to restore full width. Verify the keyboard reaches both screen edges in full mode and clears the home indicator.
9. Type a long note; the writing area should scroll while the keyboard stays at the bottom. Tap the writing area and confirm the native keyboard stays closed.
10. Switch away from Safari and return; verify shakes still work and ordinary typing does not trigger a switch.
11. Tap backspace once, then hold it. Verify that it deletes repeatedly during the hold and stops when you release it or slide off the key.
12. Rotate to landscape and verify the writing area, Clear button, and bottom keyboard row remain usable.
13. Change hand, width, and sensitivity, then reload. Verify the settings return and the note is empty.

To test an updated build, run `npm run build`, upload `dist/` to your HTTPS host, and open that address directly in Safari. A configured HTTPS tunnel to `npm run dev` is also suitable for live development; this project does not configure a tunnel automatically.

The manual toggle verifies layout only, not sensor detection.

## Limitations

Physical iPhone regression checks remain outstanding for this version, including Safari browser chrome, home-indicator insets, motion permission, real shakes, cooldown, accidental activation, and background/resume.

The keyboard works only inside this page; it is not a system keyboard. Holding hand is selected manually. There is no autocorrect or arbitrary caret placement yet. Tap Shift once for the next capital, double-tap it for Caps Lock, and tap again to unlock. Holding backspace deletes repeatedly. Hand, compact width, and sensitivity persist across reloads when browser storage is available. Entered text resets on reload. The writing area is read-only to avoid opening the native phone keyboard; use the custom keys. Physical-phone regression tests remain necessary after changes.

## Privacy

Application code keeps entered text in page memory and does not send it to a server. Typography uses system monospace fonts; no external font request is needed. The hosting provider may maintain its own access logs.

## Research plan

Later evaluation will compare full-width typing, manual compact-mode activation, and shake activation. Planned measures include activation time, typing speed, text errors, accidental activation, and perceived comfort. Evaluation is deferred until after the progress presentation.

## Typing speed and sentence practice

Choose Free typing for a note or Sentence practice to copy the same prompt using each layout. Correct highlighted mistakes with backspace. Retry starts the sentence again. Switching activities preserves the note and practice progress for this visit.

WPM uses five characters per word and measures from the first edit to the last. A score appears after five seconds of typing. Completing the whole sentence in one uninterrupted run also produces a score for faster attempts. Spaces count, deletions remove credit, and practice credits only the matching prefix. Ten seconds without an edit ends the run at the last edit. The next run starts fresh. Reset WPM clears all speed measurements immediately and preserves the text.

Settings shows time-weighted speeds and measured time for full width, compact left, and compact right within the selected activity. Changing layout, opening Settings, or leaving the tab ends the run. Hardware typing has a separate score. Switching input devices starts a new measurement.
