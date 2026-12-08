import { useEffect, useRef } from "react";
import type { Hand } from "../types";

interface Props {
  numeric: boolean;
  shift: boolean;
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
  compact,
  width,
  hand,
  enabled,
  onPress,
  onToggle,
}: Props) {
  const timer = useRef<number | undefined>(undefined);
  const repeated = useRef(false);
  function stopRepeat() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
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
  function startRepeat() {
    stopRepeat();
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
          onClick={onToggle}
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
              onClick={onToggle}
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
                  key={key}
                  type="button"
                  className={[
                    "key",
                    ["shift", "backspace", "123", "ABC", "enter"].includes(
                      key,
                    ) && "special",
                    key === "space" && "space",
                    key === "shift" && shift && "active",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  aria-label={key}
                  aria-pressed={key === "shift" ? shift : undefined}
                  onPointerDown={(event) => {
                    if (
                      key === "backspace" &&
                      event.isPrimary &&
                      event.button === 0
                    ) {
                      if (
                        event.currentTarget.hasPointerCapture?.(event.pointerId)
                      )
                        event.currentTarget.releasePointerCapture(
                          event.pointerId,
                        );
                      startRepeat();
                    }
                  }}
                  onPointerUp={stopRepeat}
                  onPointerLeave={stopRepeat}
                  onPointerCancel={stopRepeat}
                  onBlur={key === "backspace" ? stopRepeat : undefined}
                  onClick={(event) => {
                    if (
                      key !== "backspace" ||
                      event.detail === 0 ||
                      !repeated.current
                    )
                      onPress(key);
                    repeated.current = false;
                    if (event.detail > 0)
                      document
                        .getElementById("text")
                        ?.focus({ preventScroll: true });
                  }}
                >
                  {labels[key] || (shift ? key.toUpperCase() : key)}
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
