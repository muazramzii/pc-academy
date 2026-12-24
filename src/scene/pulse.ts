/*
 * Frames are drawn on request. A scene that nothing moves in costs no GPU time, which keeps laptops cool and quiet.
 * State changes call `wake`, and running fans or pulsing guides keep asking for the next frame themselves.
 * Shadows are drawn again only while a scene is awake, so anything that moves a shadow has to call `wake`.
 */
let until = 0;
const listeners = new Set<(ms: number) => void>();

/** Keeps every visible scene drawing for the given time, long enough for damped movement to settle. */
export function wake(ms = 1600) {
  until = Math.max(until, performance.now() + ms);
  listeners.forEach((f) => f(ms));
}
export const awake = () => performance.now() < until;
export const onWake = (f: (ms: number) => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
