import { useEffect, useRef } from "react";

import { sentence, type useKeyboard } from "../hooks/useKeyboard";
export function TypingArea({
  keyboard,
}: {
  keyboard: ReturnType<typeof useKeyboard>;
}) {
  const { value, practice } = keyboard;
  const mismatch = practice
    ? [...sentence].findIndex((ch, i) => i < value.length && ch !== value[i])
    : -1;
  const cursor = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const area = text.current;
    if (!area) return;
    if (practice && cursor.current) {
      const caret = cursor.current.getBoundingClientRect();
      const bounds = area.getBoundingClientRect();
      if (caret.bottom > bounds.bottom)
        area.scrollTop += caret.bottom - bounds.bottom;
      if (caret.top < bounds.top) area.scrollTop -= bounds.top - caret.top;
    } else area.scrollTop = area.scrollHeight;
  }, [value, practice]);
  return (
    <section className="notes" aria-label="Note">
      <div className="noteToolbar">
        <select
          aria-label="Typing mode"
          value={practice ? "practice" : "free"}
          onChange={() => {
            keyboard.changeMode();
            text.current?.focus();
          }}
        >
          <option value="free">Free typing</option>
          <option value="practice">Sentence practice</option>
        </select>
        <button
          id="clear"
          onClick={() => {
            keyboard.clear();
            text.current?.focus();
          }}
        >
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
              {sentence.slice(0, mismatch < 0 ? value.length : mismatch)}
            </span>
            {mismatch >= 0 && (
              <mark title={"Typed: " + value.slice(mismatch)}>
                {sentence.slice(mismatch, value.length)}
              </mark>
            )}
            <span
              ref={cursor}
              className={
                value.length < sentence.length ? "practiceCursor" : undefined
              }
            ></span>
            <span className="prompt">{sentence.slice(value.length)}</span>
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
        <span title="Typing speed on the on-screen keyboard">
          {keyboard.wpm ?? "\u2014"} WPM
        </span>
        <button
          onClick={() => {
            keyboard.reset();
            text.current?.focus();
          }}
        >
          Reset WPM
        </button>
      </div>
    </section>
  );
}
