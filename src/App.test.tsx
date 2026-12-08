import { StrictMode } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { sentence } from "./hooks/useKeyboard";
import { App } from "./App";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
function mount() {
  return render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}
function sample(x: number) {
  const event = new Event("devicemotion");
  Object.defineProperties(event, {
    acceleration: { value: { x, y: 0, z: 0 } },
    accelerationIncludingGravity: { value: null },
  });
  act(() => {
    window.dispatchEvent(event);
  });
}
async function enable(permission = "granted") {
  vi.stubGlobal("isSecureContext", true);
  vi.stubGlobal("DeviceMotionEvent", {
    requestPermission: vi.fn().mockResolvedValue(permission),
  });
  await act(async () => {
    click("Enable motion");
  });
}

describe("keyboard migration", () => {
  it("keeps one sensor listener across settings changes and preserves notes in the modal", async () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const view = mount();
    click("a");
    await enable();
    const listenerCount = () =>
      add.mock.calls.filter(([name]) => name === "devicemotion").length;
    expect(listenerCount()).toBe(1);
    click("Open settings");
    fireEvent.change(
      screen.getByRole("slider", { name: /Shake sensitivity/ }),
      { target: { value: "18" } },
    );
    fireEvent.keyDown(document.body, { key: "z" });
    expect(document.getElementById("text")?.textContent).toBe("a");
    expect(listenerCount()).toBe(1);
    click("Close settings");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Open settings" }),
    );
    view.unmount();
    expect(
      remove.mock.calls.filter(([name]) => name === "devicemotion"),
    ).toHaveLength(1);
  });
  it("preserves typing, shift, numeric keys, deletion, layout changes, and clearing", () => {
    mount();
    click("h");
    click("shift");
    click("i");
    click("space");
    click("123");
    click("1");
    click("backspace");
    click("enter");
    click("ABC");
    expect(screen.getByRole("textbox").textContent).toBe("hI \n");
    click("Manual layout toggle");
    click("Open settings");
    click("← Left hand");
    fireEvent.change(screen.getByRole("slider", { name: /Compact width/ }), {
      target: { value: "70" },
    });
    expect(document.getElementById("keyboard")?.style.width).toBe("70%");
    expect(document.getElementById("keyboard")?.style.marginRight).toBe("auto");
    click("Close settings");
    click("Restore full width");
    expect(screen.getByRole("textbox").textContent).toBe("hI \n");
    expect(document.getElementById("keyboard")?.style.width).toBe("100%");
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "x" });
    expect(screen.getByRole("textbox").textContent).toBe("hI \nx");
    click("Open settings");
    fireEvent.keyDown(screen.getByRole("slider", { name: /Compact width/ }), {
      key: "z",
    });
    expect(screen.getByRole("textbox").textContent).toBe("hI \nx");
    click("Close settings");
    click("Clear");
    expect(screen.getByText("0 characters")).toBeTruthy();
  });

  it("accepts hardware typing while a custom key has focus", () => {
    mount();
    const key = screen.getByRole("button", { name: "q" });
    key.focus();
    fireEvent.click(key);
    fireEvent.keyDown(key, { key: "z" });
    expect(screen.getByRole("textbox").textContent).toBe("qz");
    fireEvent.keyDown(key, { key: "Backspace" });
    expect(screen.getByRole("textbox").textContent).toBe("q");
    expect(fireEvent.keyDown(key, { key: "Enter" })).toBe(true);
    expect(fireEvent.keyDown(key, { key: " " })).toBe(true);
    expect(screen.getByRole("textbox").textContent).toBe("q");
  });

  it.each(["pointerUp", "pointerCancel", "pointerLeave"] as const)(
    "stops backspace repeat on %s",
    (stopEvent) => {
      vi.useFakeTimers();
      mount();
      const note = screen.getByRole("textbox");
      for (const key of "abcdef") fireEvent.keyDown(note, { key });
      const backspace = screen.getByRole("button", { name: "backspace" });

      fireEvent.pointerDown(backspace, { isPrimary: true, button: 0 });
      act(() => vi.advanceTimersByTime(449));
      expect(note.textContent).toBe("abcdef");
      act(() => vi.advanceTimersByTime(86));
      expect(note.textContent).toBe("abcd");

      fireEvent[stopEvent](backspace);
      if (stopEvent === "pointerUp") fireEvent.click(backspace, { detail: 1 });
      act(() => vi.advanceTimersByTime(500));
      expect(note.textContent).toBe("abcd");

      fireEvent.pointerDown(backspace, { isPrimary: true, button: 0 });
      fireEvent.pointerUp(backspace);
      fireEvent.click(backspace, { detail: 1 });
      expect(note.textContent).toBe("abc");
    },
  );

  it("restores all preferences on a fresh mount and keeps notes in memory", () => {
    const view = mount();
    click("q");
    click("Open settings");
    click("← Left hand");
    fireEvent.change(screen.getByRole("slider", { name: /Compact width/ }), {
      target: { value: "70" },
    });
    fireEvent.change(
      screen.getByRole("slider", { name: /Shake sensitivity/ }),
      {
        target: { value: "18" },
      },
    );
    view.unmount();

    mount();
    expect(screen.getByText("0 characters")).toBeTruthy();
    click("Manual layout toggle");
    expect(screen.getByText(/One-handed .*left/)).toBeTruthy();
    expect(document.getElementById("keyboard")?.style.width).toBe("70%");
    click("Open settings");
    expect(
      screen.getByRole<HTMLInputElement>("slider", {
        name: /Shake sensitivity/,
      }).value,
    ).toBe("18");
  });

  it("keeps motion opt-in and handles denied, unsupported, and insecure access", async () => {
    mount();
    await enable("denied");
    expect(screen.getByText(/Motion permission was not granted/)).toBeTruthy();
    vi.stubGlobal("DeviceMotionEvent", undefined);
    await act(async () => {
      click("Enable motion");
    });
    expect(screen.getByText(/Motion is unavailable here/)).toBeTruthy();
    vi.stubGlobal("isSecureContext", false);
    await act(async () => {
      click("Enable motion");
    });
    expect(screen.getByText(/Motion needs HTTPS/)).toBeTruthy();
  });

  it("handles no-data, synthetic shakes, cooldown, pause, and effect cleanup", async () => {
    vi.useFakeTimers();
    let now = 100;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const view = mount();
    await enable();
    expect(screen.getAllByText("Waiting for sensor")[0]).toBeTruthy();
    now = 4200;
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getAllByText("No sensor data yet")[0]).toBeTruthy();
    sample(20);
    now = 4250;
    sample(0);
    now = 4400;
    sample(20);
    expect(screen.getByText(/One-handed .*right/)).toBeTruthy();
    click("Open settings");
    expect(screen.getByText(/Gesture switches: 1/)).toBeTruthy();
    now = 4500;
    sample(0);
    now = 4600;
    sample(20);
    expect(screen.getByText(/Gesture switches: 1/)).toBeTruthy();
    now = 5900;
    sample(0);
    now = 6000;
    sample(20);
    now = 6100;
    sample(0);
    now = 6200;
    sample(20);
    expect(screen.getByText("Full-width mode")).toBeTruthy();
    expect(screen.getByText(/Gesture switches: 2/)).toBeTruthy();
    click("Close settings");
    click("Pause motion");
    sample(20);
    expect(screen.getAllByText("Motion is off")[0]).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1800);
    });
    expect(vi.getTimerCount()).toBe(0);
    await enable();
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
    sample(20);
  });
});

it("freezes a measured run, starts a fresh one after idle, and resets immediately", () => {
  vi.useFakeTimers();
  let now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  mount();
  for (const ch of "abcde") click(ch);
  now = 6000;
  click("f");
  expect(screen.getByText("12 WPM")).toBeTruthy();
  now = 16000;
  act(() => {
    vi.advanceTimersByTime(10000);
  });
  expect(screen.getByText("12 WPM")).toBeTruthy();
  click("g");
  expect(screen.queryByText("12 WPM")).toBeNull();
  click("Open settings");
  expect(screen.getByText(/Full width .*12 WPM/)).toBeTruthy();
  click("Close settings");
  click("Reset WPM");
  expect(screen.getByRole("textbox").textContent).toBe("abcdefg");
  click("Open settings");
  expect(screen.queryByText(/12 WPM/)).toBeNull();
});
it("requires an exact practice sentence and preserves the free note", () => {
  mount();
  click("q");
  const select = screen.getByRole("combobox", { name: "Typing mode" });
  fireEvent.change(select, { target: { value: "practice" } });
  expect(document.activeElement).toBe(screen.getByRole("textbox"));
  click("x");
  expect(screen.getByRole("textbox").textContent).toBe("x" + sentence.slice(1));
  expect(screen.getByText('Expected "A"')).toBeTruthy();
  click("backspace");
  for (const ch of sentence)
    fireEvent.keyDown(screen.getByRole("textbox"), { key: ch });
  expect(screen.getByText("Complete")).toBeTruthy();
  click("Retry");
  expect(screen.getByText("Copy the sentence")).toBeTruthy();
  fireEvent.change(select, { target: { value: "free" } });
  expect(screen.getByRole("textbox").textContent).toBe("q");
});

it("scores a complete on-screen sentence even when it takes under five seconds", () => {
  let now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  mount();
  fireEvent.change(screen.getByRole("combobox"), {
    target: { value: "practice" },
  });
  click("shift");
  const prompt = sentence;
  for (const ch of prompt) {
    now += 20;
    click(ch === " " ? "space" : ch.toLowerCase());
  }
  const expected = Math.round(
    (prompt.length * 12000) / ((prompt.length - 1) * 20),
  );
  expect(screen.getByText(expected + " WPM")).toBeTruthy();
  click("Retry");
  expect(document.activeElement).toBe(screen.getByRole("textbox"));
});
it("excludes time spent in the background and credits the selected layout", () => {
  let now = 100;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  mount();
  click("Manual layout toggle");
  click("a");
  now += 6000;
  click("b");
  vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  fireEvent(document, new Event("visibilitychange"));
  now += 2000;
  click("c");
  click("Open settings");
  expect(screen.getByText(/Compact right - 4 WPM/)).toBeTruthy();
  expect(screen.getByText("Full width - No score")).toBeTruthy();
});

it("keeps Caps Lock through spaces and numeric input, then unlocks", () => {
  mount();
  for (const key of [
    "shift",
    "shift",
    "a",
    "space",
    "b",
    "123",
    "1",
    "ABC",
    "c",
    "shift",
    "d",
  ])
    click(key);
  expect(screen.getByRole("textbox").textContent).toBe("A B1Cd");
});
it("counts overlapping touch contacts once even if only the primary gets a click", () => {
  mount();
  const touch = (name: string, id: number, primary: boolean) => {
    const button = screen.getByRole("button", { name });
    fireEvent.pointerDown(button, {
      button: 0,
      pointerType: "touch",
      pointerId: id,
      isPrimary: primary,
    });
    return () => {
      fireEvent.pointerUp(button, { pointerType: "touch", pointerId: id });
      if (primary) fireEvent.click(button, { detail: 1 });
    };
  };
  const shift = touch("shift", 1, true);
  const letter = touch("a", 2, false);
  letter();
  shift();
  const space = touch("space", 3, true);
  space();
  expect(screen.getByRole("textbox").textContent).toBe("A ");
});
it("records hardware typing separately and transfers focus from a control on the first letter", () => {
  let now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  mount();
  const toggle = screen.getByRole("button", { name: "Manual layout toggle" });
  toggle.focus();
  fireEvent.keyDown(toggle, { key: "A" });
  expect(document.activeElement).toBe(screen.getByRole("textbox"));
  now = 3000;
  fireEvent.keyDown(document.activeElement!, { key: " " });
  now = 6000;
  fireEvent.keyDown(document.activeElement!, { key: "B" });
  expect(screen.getByRole("textbox").textContent).toBe("A B");
  expect(screen.getByText("6 WPM")).toBeTruthy();
  click("Open settings");
  expect(screen.getByText(/Hardware keyboard - 6 WPM/)).toBeTruthy();
  expect(screen.getByText("Full width - No score")).toBeTruthy();
});

it("handles the compatibility click after touching the numeric toggle exactly once", () => {
  mount();
  const toggle = screen.getByRole("button", { name: "123" });
  fireEvent.pointerDown(toggle, {
    pointerType: "touch",
    button: 0,
    pointerId: 1,
    isPrimary: true,
  });
  const abc = screen.getByRole("button", { name: "ABC" });
  fireEvent.pointerUp(abc, { pointerType: "touch", pointerId: 1 });
  fireEvent.click(abc, { detail: 1 });
  click("9");
  expect(screen.getByRole("textbox").textContent).toBe("9");
});
