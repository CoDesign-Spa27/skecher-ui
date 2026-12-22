export type FuzzyMatch = { score: number; indices: number[] };

const SEPARATOR = /[\s\-_/.:]/;
const MATCH = 1;
const FIRST = 3;
const BOUNDARY = 2.5;
const CONSECUTIVE = 2;
const GAP = 0.15;

function boundaryBonus(text: string, index: number) {
  if (index === 0) return FIRST;
  const before = text[index - 1];
  if (SEPARATOR.test(before)) return BOUNDARY;
  const char = text[index];
  if (before === before.toLowerCase() && char !== char.toLowerCase()) return BOUNDARY;
  return 0;
}

export function fuzzyMatch(query: string, text: string): FuzzyMatch | null {
  const needle = query.toLowerCase().replace(/\s+/g, "");
  if (!needle) return { indices: [], score: 0 };
  const haystack = text.toLowerCase();
  const n = needle.length;
  const m = haystack.length;
  if (n > m) return null;

  const scores = Array.from({ length: n }, () =>
    new Float64Array(m).fill(Number.NEGATIVE_INFINITY),
  );
  const from = Array.from({ length: n }, () => new Int32Array(m).fill(-1));

  for (let i = 0; i < n; i++) {
    let gapBest = Number.NEGATIVE_INFINITY;
    let gapFrom = -1;
    for (let j = i; j < m; j++) {
      if (i > 0 && j >= 2) {
        const candidate = scores[i - 1][j - 2] - GAP;
        gapBest -= GAP;
        if (candidate > gapBest) {
          gapBest = candidate;
          gapFrom = j - 2;
        }
      }
      if (haystack[j] !== needle[i]) continue;
      const own = MATCH + boundaryBonus(text, j);
      if (i === 0) {
        scores[i][j] = own - Math.min(j, 12) * GAP;
        continue;
      }
      const chained = j > 0 ? scores[i - 1][j - 1] + CONSECUTIVE : Number.NEGATIVE_INFINITY;
      if (chained >= gapBest && chained > Number.NEGATIVE_INFINITY) {
        scores[i][j] = chained + own;
        from[i][j] = j - 1;
      } else if (gapBest > Number.NEGATIVE_INFINITY) {
        scores[i][j] = gapBest + own;
        from[i][j] = gapFrom;
      }
    }
  }

  let end = -1;
  let best = Number.NEGATIVE_INFINITY;
  for (let j = 0; j < m; j++) {
    if (scores[n - 1][j] > best) {
      best = scores[n - 1][j];
      end = j;
    }
  }
  if (end < 0) return null;

  const indices: number[] = [];
  for (let i = n - 1, j = end; i >= 0; j = from[i][j], i--) indices.unshift(j);

  const phrase = query.trim().toLowerCase();
  const contains = haystack.includes(phrase);
  if (!contains && boundaryBonus(text, indices[0]) === 0) return null;
  if (haystack.startsWith(phrase)) best += 6;
  else if (contains) best += 3;

  return { indices, score: best / n + n * 0.25 };
}

export function wordPrefixScore(query: string, words: string) {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 0;
  const pool = words.toLowerCase().split(/[^a-z0-9]+/);
  for (const token of tokens) {
    if (!pool.some((word) => word.startsWith(token))) return 0;
  }
  return tokens.length * 1.5;
}
