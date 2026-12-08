import { useEffect, useRef } from "react";

import { sentence, type useKeyboard } from "../hooks/useKeyboard";
export function TypingArea({
  keyboard,
}: {
  keyboard: ReturnType<typeof useKeyboard>;
}) {
  const { value, practice } = keyboard;
  const mismatch = Array.from(value).findIndex((ch, i) => ch !== sentence[i]);
  const text = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (text.current) text.current.scrollTop = text.current.scrollHeight;
  }, [value]);
  return (
    <section className="notes" aria-label="Note">
      <div className="noteToolbar">
        <select
          aria-label="Typing mode"
          value={practice ? "practice" : "free"}
          onChange={keyboard.changeMode}
        >
          <option value="free">Free typing</option>
          <option value="practice">Sentence practice</option>
        </select>
        <button id="clear" onClick={keyboard.clear}>
          {practice ? "Retry" : "Clear"}
        </button>
      </div>
      <div
        ref={text}
        id="text"
        data-practice={practice}
        role="textbox"
        aria-label="Typed text; use the custom keyboard below"
        aria-readonly="true"
        aria-multiline="true"
        tabIndex={0}
      >
        {practice ? (
          <>
            <span>
              {value.slice(0, mismatch < 0 ? value.length : mismatch)}
            </span>
            {mismatch >= 0 && <mark>{value.slice(mismatch)}</mark>}
            <span className="prompt">
              {sentence.slice(mismatch < 0 ? value.length : mismatch)}
            </span>
          </>
        ) : (
          value || <span className="placeholder">Start typing…</span>
        )}
      </div>
      <div className="textMeta">
        <span id="count">
          {practice
            ? value === sentence
              ? "Complete"
              : mismatch >= 0
                ? "Correct the highlighted text"
                : "Copy the sentence"
            : Array.from(value).length + " characters"}
        </span>
        <span>{keyboard.wpm ?? "\u2014"} WPM</span>
        <button onClick={keyboard.reset}>Reset WPM</button>
      </div>
    </section>
  );
}
