// Offline adapter for the public static site. The SDK stays in the portal package.
export function connect() {
  let box;
  try { box = window.localStorage; } catch { /* Memory-only play in private frames. */ }
  return { standalone: true, box, muted: false, listen() {}, ready() {}, active() {}, won() {} };
}
