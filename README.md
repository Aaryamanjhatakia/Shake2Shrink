# Shake to Shrink

A functional web prototype for an HCI project exploring gesture-activated one-handed smartphone typing.

Type on the custom keyboard, shake the phone to shrink it toward your selected hand, and shake again to restore full width.

[Source code on GitHub](https://github.com/Aaryamanjhatakia/Shake2Shrink) | [Guide to the code](#code-structure)

## Status

The prototype uses React, TypeScript, and Vite. On December 8, 2026, the project owner retested the updated keyboard in iPhone Safari over HTTPS and reported that typing worked well after the duplicate-tap fix. A participant study is planned.

## Features

- Shake or use the manual toggle to switch between full width and a compact keyboard aligned to either hand.
- Choose the compact width and shake sensitivity in Settings. These preferences persist across reloads.
- Tap Shift for one capital, double-tap for Caps Lock, and tap again to unlock. Use numbers, punctuation, space, return, or hold backspace to delete repeatedly.
- Write a free-form note or copy a fixed practice sentence with highlighted errors. Compare typing speeds by layout in Settings.
- Enable or pause motion from the main screen. Settings shows sensor samples and gesture switches.

## Typing speed and sentence practice

Choose Free typing for a note or Sentence practice to copy the same prompt using each layout. Correct highlighted mistakes with backspace. Retry starts the sentence again. Switching activities preserves the note and practice progress for this visit.

WPM uses five characters per word and measures from the first edit to the last. A score appears after five seconds of typing. Completing the whole sentence in one uninterrupted run also produces a score for faster attempts. Spaces count, deletions remove credit, and practice credits only the matching prefix. Ten seconds without an edit ends the run at the last edit. The next run starts fresh. Reset WPM clears all speed measurements immediately and preserves the text.

Settings shows time-weighted speeds and measured time for full width, compact left, and compact right within the selected activity. Changing layout, opening Settings, or leaving the tab ends the run. Hardware typing has a separate score. Switching input devices starts a new measurement.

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

## Code structure

Start with [src/App.tsx](src/App.tsx) to see how the keyboard, typing area, settings, and motion status fit together.

| Location | Responsibility |
| --- | --- |
| [index.html](index.html) and [src/main.tsx](src/main.tsx) | Provide the page entry point and mount the React app. |
| [src/App.tsx](src/App.tsx) | Connects the components and hooks, manages keyboard layout, and loads and saves user preferences. |
| [src/components/](src/components/) | `Keyboard.tsx` renders the keys. `TypingArea.tsx` displays the note or practice sentence and typing speed. `Settings.tsx` presents preferences and speed comparisons. `MotionStatus.tsx` displays sensor status and motion controls. |
| [src/hooks/useKeyboard.ts](src/hooks/useKeyboard.ts) | Handles edits from the on-screen and physical keyboards, tracks sentence progress, and calculates WPM. |
| [src/hooks/useMotion.ts](src/hooks/useMotion.ts) and [src/motion/shakeDetector.ts](src/motion/shakeDetector.ts) | The hook handles motion permission and sensor listeners. The detector filters gravity, looks for two acceleration peaks, and enforces a cooldown between shakes. |
| [src/styles.css](src/styles.css) and [src/types.ts](src/types.ts) | Define responsive layouts and reduced-motion styling, and provide shared TypeScript types, respectively. |
| [src/App.test.tsx](src/App.test.tsx) and [src/motion/shakeDetector.test.ts](src/motion/shakeDetector.test.ts) | Cover app interactions and shake detection with simulated sensor readings. |
| [vite.config.ts](vite.config.ts), [tsconfig.json](tsconfig.json), and [package.json](package.json) | Configure Vite, TypeScript, and the commands listed under Development. |

**Following a keystroke.** When a user taps a letter, `Keyboard.tsx` calls the input handler supplied by `App.tsx`. The keyboard hook updates the text and typing measurements, and the typing area displays the result.

**Following a shake.** The motion hook passes sensor samples to the detector. When the detector recognizes a shake, the hook calls the same layout toggle used by the manual control. React then renders the keyboard at full width or aligned to the selected hand.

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

The Safari typing retest covered everyday keyboard use. The full device checklist also covers Safari browser chrome, home-indicator insets, motion permission, real shakes, cooldown, accidental activation, and background/resume.

The keyboard works only inside this page; it is not a system keyboard. Holding hand is selected manually. There is no autocorrect or arbitrary caret placement yet. Hand, compact width, and sensitivity persist across reloads when browser storage is available. Entered text resets on reload. The writing area is read-only to avoid opening the native phone keyboard; use the custom keys. Physical-phone regression tests remain necessary after changes.

## Privacy

Application code keeps entered text in page memory and does not send it to a server. Typography uses system monospace fonts; no external font request is needed. The hosting provider may maintain its own access logs.

## Research plan

Later evaluation will compare full-width typing, manual compact-mode activation, and shake activation. Planned measures include activation time, typing speed, text errors, accidental activation, and perceived comfort. Evaluation is deferred until after the progress presentation.
