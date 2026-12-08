import { useEffect, useEffectEvent, useRef } from "react";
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
  const keys = useRef<HTMLDivElement>(null);
  const eraseContact = useRef<number | null>(null);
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
    eraseContact.current = null;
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
  const handleTouchStart = useEffectEvent((event: TouchEvent) => {
    for (const touch of Array.from(event.changedTouches)) {
      const button =
        touch.target instanceof Element
          ? touch.target.closest<HTMLButtonElement>("button[data-key]")
          : null;
      const key = button?.dataset.key;
      if (!key) continue;
      // Cancel native click synthesis at the touch source, including WebKit's mouse-style click.
      event.preventDefault();
      if (key === "backspace") {
        startRepeat(touch.identifier);
        eraseContact.current = touch.identifier;
      } else {
        onPress(key);
        focusText();
      }
    }
  });
  const handleTouchEnd = useEffectEvent((event: TouchEvent) => {
    if (event.cancelable) event.preventDefault();
    for (const touch of Array.from(event.changedTouches)) {
      if (touch.identifier !== eraseContact.current) continue;
      stopRepeat();
      if (!repeated.current && event.type === "touchend") {
        onPress("backspace");
        focusText();
      }
    }
  });
  useEffect(() => {
    const board = keys.current;
    if (!board) return;
    const start = (event: TouchEvent) => handleTouchStart(event);
    const end = (event: TouchEvent) => handleTouchEnd(event);
    const move = (event: TouchEvent) => {
      for (const touch of Array.from(event.changedTouches)) {
        if (touch.identifier !== eraseContact.current) continue;
        const hit = document.elementFromPoint(touch.clientX, touch.clientY);
        if (!hit?.closest('[data-key="backspace"]')) stopRepeat();
      }
    };
    board.addEventListener("touchstart", start, { passive: false });
    board.addEventListener("touchend", end, { passive: false });
    board.addEventListener("touchcancel", end);
    board.addEventListener("touchmove", move);
    return () => {
      board.removeEventListener("touchstart", start);
      board.removeEventListener("touchend", end);
      board.removeEventListener("touchcancel", end);
      board.removeEventListener("touchmove", move);
    };
  }, []);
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
          ref={keys}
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
                  data-key={key}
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
                    if (event.button !== 0 || event.pointerType === "touch")
                      return;
                    if (key === "backspace") {
                      if (button.hasPointerCapture?.(event.pointerId))
                        button.releasePointerCapture(event.pointerId);
                      startRepeat(event.pointerId);
                    }
                  }}
                  onPointerUp={(event) => {
                    if (
                      event.pointerType === "touch" ||
                      key !== "backspace" ||
                      repeatPointer.current !== event.pointerId
                    )
                      return;
                    stopRepeat();
                  }}
                  onPointerLeave={(event) => {
                    if (
                      event.pointerType !== "touch" &&
                      repeatPointer.current === event.pointerId
                    )
                      stopRepeat();
                  }}
                  onPointerCancel={(event) => {
                    if (
                      event.pointerType !== "touch" &&
                      repeatPointer.current === event.pointerId
                    )
                      stopRepeat();
                  }}
                  onBlur={key === "backspace" ? stopRepeat : undefined}
                  onClick={(event) => {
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
