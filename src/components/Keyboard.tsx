import { useEffect, useRef } from "react";
import type { Hand } from "../types";

interface Props {
  numeric: boolean;
  shift: boolean;
  capsLock: boolean;
  compact: boolean;
  width: number;
  hand: Hand;
  enabled: boolean;
  onPress: (key: string) => void;
  onToggle: () => void;
}
const alphabetRows = [
  "qwertyuiop".split(""),
  "asdfghjkl".split(""),
  ["shift", ..."zxcvbnm", "backspace"],
  ["123", ",", "space", ".", "enter"],
];
const numberRows = [
  "1234567890".split(""),
  ["-", "/", ":", ";", "(", ")", "$", "&", "@", '"'],
  ["shift", ".", ",", "?", "!", "'", "backspace"],
  ["ABC", "space", "enter"],
];
const labels: Record<string, string> = {
  shift: "⇧",
  backspace: "⌫",
  space: "space",
  enter: "return",
};

export function Keyboard({
  numeric,
  shift,
  capsLock,
  compact,
  width,
  hand,
  enabled,
  onPress,
  onToggle,
}: Props) {
  const pointerType = useRef("");
  const repeatPointer = useRef<number | null>(null);
  function focusText() {
    document.getElementById("text")?.focus({ preventScroll: true });
  }
  const timer = useRef<number | undefined>(undefined);
  const repeated = useRef(false);
  function stopRepeat() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    repeatPointer.current = null;
  }
  useEffect(() => {
    function stopWhenHidden() {
      if (document.hidden) stopRepeat();
    }
    document.addEventListener("visibilitychange", stopWhenHidden);
    window.addEventListener("blur", stopRepeat);
    return () => {
      stopRepeat();
      window.removeEventListener("blur", stopRepeat);
      document.removeEventListener("visibilitychange", stopWhenHidden);
    };
  }, []);
  function startRepeat(pointerId: number) {
    stopRepeat();
    repeatPointer.current = pointerId;
    repeated.current = false;
    function erase() {
      repeated.current = true;
      onPress("backspace");
      timer.current = window.setTimeout(erase, 85);
    }
    timer.current = window.setTimeout(erase, 450);
  }
  return (
    <div className="keyboardArea" data-hand={hand} data-compact={compact}>
      <div className="keyboardTop">
        <span id="layoutLabel">
          {compact ? `One-handed · ${hand}` : "Full width"}
        </span>
        <button
          id="toggle"
          onClick={(event) => {
            onToggle();
            if (event.detail > 0) focusText();
          }}
          aria-label="Manual layout toggle"
        >
          {compact ? "Full width" : "One-handed"} <span>· manual</span>
        </button>
      </div>
      <div className="keyboardDock">
        {compact && (
          <div className="restoreSpace" style={{ width: `${100 - width}%` }}>
            <button
              className="restoreButton"
              aria-label="Restore full width"
              onClick={(event) => {
                onToggle();
                if (event.detail > 0) focusText();
              }}
            >
              <span aria-hidden="true">{hand === "right" ? "→" : "←"}</span>
            </button>
          </div>
        )}
        <div
          id="keyboard"
          style={{
            width: compact ? `${width}%` : "100%",
            marginLeft: hand === "right" ? "auto" : "0",
            marginRight: hand === "left" ? "auto" : "0",
          }}
        >
          {(numeric ? numberRows : alphabetRows).map((row, index) => (
            <div className="row" key={index}>
              {row.map((key) => (
                <button
                  key={key === "ABC" ? "123" : key}
                  type="button"
                  className={[
                    "key",
                    ["shift", "backspace", "123", "ABC", "enter"].includes(
                      key,
                    ) && "special",
                    key === "space" && "space",
                    key === "shift" && (shift || capsLock) && "active",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  aria-label={key}
                  aria-pressed={key === "shift" ? shift || capsLock : undefined}
                  title={
                    key === "shift"
                      ? capsLock
                        ? "Caps Lock on. Tap to unlock."
                        : "Shift. Double-tap for Caps Lock."
                      : undefined
                  }
                  onPointerDown={(event) => {
                    const button = event.currentTarget;
                    if (event.button !== 0) return;
                    pointerType.current = event.pointerType;
                    if (event.pointerType === "touch") {
                      event.preventDefault();
                      if (key !== "backspace") {
                        onPress(key);
                        focusText();
                        return;
                      }
                    }
                    if (key === "backspace") {
                      if (button.hasPointerCapture?.(event.pointerId))
                        button.releasePointerCapture(event.pointerId);
                      startRepeat(event.pointerId);
                    }
                  }}
                  onPointerUp={(event) => {
                    if (
                      key !== "backspace" ||
                      repeatPointer.current !== event.pointerId
                    )
                      return;
                    stopRepeat();
                    if (event.pointerType === "touch" && !repeated.current) {
                      onPress(key);
                      focusText();
                    }
                  }}
                  onPointerLeave={(event) => {
                    if (repeatPointer.current === event.pointerId) stopRepeat();
                  }}
                  onPointerCancel={(event) => {
                    if (repeatPointer.current === event.pointerId) stopRepeat();
                  }}
                  onBlur={key === "backspace" ? stopRepeat : undefined}
                  onClick={(event) => {
                    if (
                      event.detail > 0 &&
                      ((event.nativeEvent as PointerEvent).pointerType ||
                        pointerType.current) === "touch"
                    )
                      return;
                    if (
                      key !== "backspace" ||
                      event.detail === 0 ||
                      !repeated.current
                    )
                      onPress(key);
                    repeated.current = false;
                    if (event.detail > 0) focusText();
                  }}
                >
                  {key === "shift" && capsLock
                    ? "\u21ea"
                    : labels[key] ||
                      (shift || capsLock ? key.toUpperCase() : key)}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="keyboardHint" id="hint">
        {enabled
          ? `Shake to ${compact ? "restore full width" : "shrink the keyboard"}`
          : "Enable motion to shake and shrink"}
      </div>
    </div>
  );
}
