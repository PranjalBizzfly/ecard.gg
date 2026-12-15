/**
 * Newspaper-style column flow for footer section 1: link groups fill the columns in reading
 * order and may continue into the next column, so every column ends at about the same height.
 */
export interface FlowGroup { head: number; links: number[]; button: number }
/** Part of one group inside one column: links [from, to). `head` marks the part with the heading. */
export interface Segment { group: number; from: number; to: number; head: boolean }

const HEAD_KEEP = 3; // a heading keeps at least this many links with it
const TAIL_KEEP = 2; // at least this many links stay with the group button

/** Unbreakable runs of links: [group, from, to, height]. */
function chunks(groups: FlowGroup[]) {
  const out: { group: number; from: number; to: number; h: number }[] = [];
  groups.forEach((g, i) => {
    const n = g.links.length;
    const cuts = [0];
    for (let k = HEAD_KEEP; k <= n - (g.button ? TAIL_KEEP : 1); k++) cuts.push(k);
    cuts.push(n);
    for (let c = 0; c + 1 < cuts.length; c++) {
      const from = cuts[c], to = cuts[c + 1];
      let h = g.links.slice(from, to).reduce((a, b) => a + b, 0);
      if (from === 0) h += g.head;
      if (to === n) h += g.button;
      out.push({ group: i, from, to, h });
    }
  });
  return out;
}

/** `base[c]` is the height of the fixed items at the top of column c (0 = none). */
export function flowColumns(groups: FlowGroup[], base: number[], gap: number): Segment[][] {
  const list = chunks(groups);
  const n = list.length, K = base.length;
  const groupsTotal = list.reduce((a, c) => a + c.h, 0) + gap * Math.max(0, groups.length - 1);
  // Target height; a column whose fixed items are already taller is left out of the average.
  let open = base.map((_, i) => i), target = 0;
  for (;;) {
    target = (groupsTotal + open.reduce((a, i) => a + base[i], 0)) / Math.max(1, open.length);
    const next = open.filter((i) => base[i] <= target);
    if (next.length === open.length) break;
    open = next;
  }
  const height = (c: number, a: number, b: number) => {
    let h = base[c];
    for (let i = a; i < b; i++) h += list[i].h + (list[i].from === 0 && (i > a || base[c] > 0) ? gap : 0);
    return h;
  };
  // best[c][i]: least squared distance from the target with chunks [0, i) in columns 0..c-1.
  const best = Array.from({ length: K + 1 }, () => new Array<number>(n + 1).fill(Infinity));
  const cut = Array.from({ length: K + 1 }, () => new Array<number>(n + 1).fill(0));
  best[0][0] = 0;
  for (let c = 1; c <= K; c++) {
    for (let i = 0; i <= n; i++) {
      for (let k = 0; k <= i; k++) {
        if (best[c - 1][k] === Infinity) continue;
        const h = height(c - 1, k, i);
        const over = base[c - 1] > target && i === k ? 0 : h - target;
        const v = best[c - 1][k] + over * over;
        if (v < best[c][i]) { best[c][i] = v; cut[c][i] = k; }
      }
    }
  }
  const columns: Segment[][] = Array.from({ length: K }, () => []);
  for (let c = K, i = n; c > 0; c--) {
    const k = cut[c][i];
    for (let x = k; x < i; x++) {
      const { group, from, to } = list[x];
      const last = columns[c - 1][columns[c - 1].length - 1];
      if (last && last.group === group) last.to = to;
      else columns[c - 1].push({ group, from, to, head: from === 0 });
    }
    i = k;
  }
  return columns;
}
