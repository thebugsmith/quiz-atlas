/**
 * Fast forward: submit the option you tap and move straight on, the way the quiz played
 * before the redesign added a second Check answer step.
 *
 * Off by default. It is a reading preference, not a score rule, so it lives in localStorage
 * and is read through useSyncExternalStore — a prerendered page never bakes it into HTML.
 * The last question is never skipped automatically: its explanation stays on screen.
 */
const FAST_FORWARD_KEY = "quiz-atlas-fast-forward";

const listeners = new Set<() => void>();

export function subscribeFastForward(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getFastForwardSnapshot(): boolean {
  try {
    return window.localStorage.getItem(FAST_FORWARD_KEY) === "on";
  } catch {
    return false;
  }
}

export const getFastForwardServerSnapshot = () => false;

export function setFastForwardEnabled(on: boolean) {
  try {
    window.localStorage.setItem(FAST_FORWARD_KEY, on ? "on" : "off");
  } catch {
    // Blocked storage: the toggle still applies for this page.
  }
  for (const listener of listeners) listener();
}
