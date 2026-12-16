/**
 * Runs `run` once the page has fully loaded and React has had a moment to finish hydrating.
 * Scripts that edit server-rendered markup (typing headings, scroll reveals) must wait for this,
 * otherwise React sees the changed HTML and warns about, or regenerates, the tree.
 * Returns a function that cancels the call.
 */
export function afterHydration(run: () => void, settleMs = 400): () => void {
  let dead = false;
  let timer = 0;
  const go = () => { timer = window.setTimeout(() => { if (!dead) run(); }, settleMs); };
  if (document.readyState === "complete") go();
  else window.addEventListener("load", go, { once: true });
  return () => { dead = true; clearTimeout(timer); window.removeEventListener("load", go); };
}
