import { useReducer, useEffect } from "react";
export const sentence =
  "A quiet breeze moved through the open window as the last train crossed the river, and the friends at the kitchen table paused their conversation to watch its lights disappear into the evening mist.";
const layouts = ["Full width", "Compact left", "Compact right"] as const;
type Layout = (typeof layouts)[number];
type Run = { start: number; last: number; chars: number; physical: boolean };
type Total = { chars: number; ms: number };
type State = {
  value: string;
  other: string;
  practice: boolean;
  layout: Layout;
  shift: boolean;
  capsLock: boolean;
  shiftTap: number | null;
  numeric: boolean;
  run: Run | null;
  previous: number | null;
  totals: Record<string, Total>;
};
type Action =
  | { type: "edit"; key: string; physical: boolean; now: number }
  | { type: "idle"; last: number }
  | { type: "boundary"; layout: Layout }
  | { type: "mode"; practice: boolean }
  | { type: "reset" | "clear" };
function wpm(chars: number, ms: number) {
  return Math.round((chars * 12000) / ms);
}
function finish(s: State, completeTrial = false): State {
  const r = s.run;
  if (!r) return s;
  const ms = r.last - r.start;
  if (ms <= 0 || (ms < 5000 && !completeTrial))
    return { ...s, run: null, previous: null };
  const id = String(s.practice) + (r.physical ? "Hardware keyboard" : s.layout);
  const prior = s.totals[id] ?? { chars: 0, ms: 0 };
  return {
    ...s,
    run: null,
    previous: wpm(r.chars, ms),
    totals: {
      ...s.totals,
      [id]: { chars: prior.chars + r.chars, ms: prior.ms + ms },
    },
  };
}
function prefix(value: string) {
  let i = 0;
  while (i < value.length && value[i] === sentence[i]) i++;
  return i;
}
function reducer(s: State, a: Action): State {
  switch (a.type) {
    case "mode":
      if (a.practice === s.practice) return s;
      return {
        ...finish(s),
        practice: a.practice,
        value: s.other,
        other: s.value,
        previous: null,
        numeric: false,
        shift: false,
        capsLock: false,
        shiftTap: null,
      };
    case "boundary": {
      const ended = finish(s);
      return {
        ...ended,
        layout: a.layout,
        previous: a.layout === s.layout ? ended.previous : null,
      };
    }
    case "reset":
      return { ...s, run: null, previous: null, totals: {} };
    case "clear":
      return {
        ...finish(s),
        value: "",
        previous: null,
        shift: false,
        capsLock: false,
        shiftTap: null,
        numeric: false,
      };
    case "idle":
      return s.run?.last === a.last ? finish(s) : s;
  }
  const { key, physical, now } = a;
  if (s.practice && s.value === sentence) return s;
  if (key === "shift") {
    const lock = !s.capsLock && s.shiftTap !== null && now - s.shiftTap <= 450;
    const shift = !s.capsLock && !s.shift && !lock;
    return { ...s, capsLock: lock, shift, shiftTap: shift ? now : null };
  }
  if (key === "123" || key === "ABC") return { ...s, numeric: !s.numeric };
  const erase = key === "backspace";
  const char =
    key === "enter"
      ? "\n"
      : key === "space"
        ? " "
        : s.shift || s.capsLock
          ? key.toUpperCase()
          : key;
  const value = erase
    ? Array.from(s.value).slice(0, -1).join("")
    : s.value + char;
  if (s.value === value || (s.practice && value.length > sentence.length))
    return s;
  if (s.run && (s.run.physical !== physical || now - s.run.last >= 10000))
    s = finish(s);
  const next = {
    ...s,
    value,
    shiftTap: null,
    shift: erase || key === "enter" || key === "space" ? s.shift : false,
  };
  if (!s.run && erase) return next;
  const delta = s.practice
    ? prefix(value) - prefix(s.value)
    : erase
      ? -1
      : Array.from(char).length;
  next.run = {
    start: s.run?.start ?? now,
    last: now,
    physical,
    chars: Math.max(0, (s.run?.chars ?? 0) + delta),
  };
  return s.practice && value === sentence
    ? finish(next, next.run.chars === sentence.length)
    : next;
}
export function useKeyboard(paused = false, layout: Layout = "Full width") {
  const [state, dispatch] = useReducer(reducer, {
    value: "",
    other: "",
    practice: false,
    layout,
    shift: false,
    capsLock: false,
    shiftTap: null,
    numeric: false,
    previous: null,
    run: null,
    totals: {},
  });
  useEffect(() => {
    dispatch({ type: "boundary", layout });
  }, [paused, layout]);
  useEffect(() => {
    const run = state.run;
    if (!run) return;
    const endOnHide = () => {
      if (document.hidden) dispatch({ type: "idle", last: run.last });
    };
    document.addEventListener("visibilitychange", endOnHide);
    const timer = window.setTimeout(
      () => dispatch({ type: "idle", last: run.last }),
      Math.max(0, 10000 - (performance.now() - run.last)),
    );
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", endOnHide);
    };
  }, [state.run]);
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        paused ||
        event.isComposing ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;
      if (event.target instanceof Element) {
        if (event.target.matches("input,textarea,select")) return;
        // Leave the native activation keys available when a control has focus.
        if (
          (event.key === " " || event.key === "Enter") &&
          event.target.closest("button,summary")
        )
          return;
      }
      if (
        event.key.length === 1 &&
        event.key !== " " &&
        event.target instanceof Element &&
        event.target.closest("button,summary")
      )
        document.getElementById("text")?.focus({ preventScroll: true });
      if (event.key === "Backspace" || event.key === "Enter") {
        event.preventDefault();
        dispatch({
          type: "edit",
          physical: true,
          now: performance.now(),
          key: event.key === "Backspace" ? "backspace" : "enter",
        });
      } else if (event.key.length === 1) {
        event.preventDefault();
        dispatch({
          type: "edit",
          physical: true,
          now: performance.now(),
          key: event.key,
        });
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [paused]);

  const { run } = state;
  const ms = run ? run.last - run.start : 0;
  const totals = finish(state).totals;
  return {
    ...state,
    wpm: run ? (ms >= 5000 ? wpm(run.chars, ms) : null) : state.previous,
    summary: [...layouts, "Hardware keyboard"].map((layout) => {
      const t = totals[String(state.practice) + layout];
      return t
        ? layout +
            " - " +
            wpm(t.chars, t.ms) +
            " WPM (" +
            (t.ms / 1000).toFixed(1) +
            " s)"
        : layout + " - No score";
    }),
    press: (key: string) =>
      dispatch({ type: "edit", key, physical: false, now: performance.now() }),
    reset: () => dispatch({ type: "reset" }),
    clear: () => dispatch({ type: "clear" }),
    changeMode: (practice: boolean) => dispatch({ type: "mode", practice }),
  };
}
