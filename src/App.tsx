import { useEffect, useRef, useState } from "react";
import { Keyboard } from "./components/Keyboard";
import { Settings } from "./components/Settings";
import { TypingArea } from "./components/TypingArea";
import { MotionStatus } from "./components/MotionStatus";
import { useKeyboard } from "./hooks/useKeyboard";
import { useMotion } from "./hooks/useMotion";
import type { Hand } from "./types";

const storageKey = "shake2shrink.preferences";

function readPreferences() {
  const defaults = { hand: "right" as Hand, width: 78, sensitivity: 13 };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    return {
      hand: saved.hand === "left" ? ("left" as const) : defaults.hand,
      width:
        Number.isInteger(saved.width) && saved.width >= 65 && saved.width <= 90
          ? Number(saved.width)
          : defaults.width,
      sensitivity:
        Number.isInteger(saved.sensitivity) &&
        saved.sensitivity >= 6 &&
        saved.sensitivity <= 20
          ? Number(saved.sensitivity)
          : defaults.sensitivity,
    };
  } catch {
    return defaults;
  }
}

export function App() {
  const [initial] = useState(readPreferences);
  const [compact, setCompact] = useState(false);
  const [hand, setHand] = useState<Hand>(initial.hand);
  const [width, setWidth] = useState(initial.width);
  const [sensitivity, setSensitivity] = useState(initial.sensitivity);
  useEffect(() => {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ hand, width, sensitivity }),
      );
    } catch {
      // Settings still work for this session when browser storage is unavailable.
    }
  }, [hand, width, sensitivity]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const settingsButton = useRef<HTMLButtonElement>(null);
  const keyboard = useKeyboard(
    settingsOpen,
    compact
      ? hand === "left"
        ? "Compact left"
        : "Compact right"
      : "Full width",
  );
  const toggleLayout = () => setCompact((value) => !value);
  const motion = useMotion(sensitivity, toggleLayout);
  const previousMode = useRef(compact);
  useEffect(() => {
    if (previousMode.current === compact) return;
    previousMode.current = compact;
    setFeedback(compact ? "One-handed mode" : "Full-width mode");
    const timer = window.setTimeout(() => setFeedback(""), 1800);
    return () => window.clearTimeout(timer);
  }, [compact]);

  return (
    <main className="workspace">
      <header className="appHeader">
        <h1>
          Shake<span>2</span>Shrink
        </h1>
        <span className="motionBadge" title={motion.status.message}>
          <span
            className={motion.connected ? "statusDot connected" : "statusDot"}
          />
          {motion.status.title}
        </span>
        <button
          ref={settingsButton}
          className="settingsButton"
          aria-label="Open settings"
          aria-haspopup="dialog"
          aria-expanded={settingsOpen}
          onClick={() => setSettingsOpen(true)}
        >
          Settings
        </button>
      </header>
      <TypingArea keyboard={keyboard} />
      <MotionStatus motion={motion} />
      <div className="modeFeedback" role="status" aria-live="polite">
        {feedback}
      </div>
      <Keyboard
        numeric={keyboard.numeric}
        shift={keyboard.shift}
        capsLock={keyboard.capsLock}
        compact={compact}
        width={width}
        hand={hand}
        enabled={motion.enabled}
        onPress={keyboard.press}
        onToggle={toggleLayout}
      />
      <Settings
        summary={keyboard.summary}
        practice={keyboard.practice}
        open={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
          settingsButton.current?.focus();
        }}
        hand={hand}
        width={width}
        sensitivity={sensitivity}
        onHandChange={setHand}
        onWidthChange={setWidth}
        onSensitivityChange={setSensitivity}
        motion={motion}
      />
    </main>
  );
}
