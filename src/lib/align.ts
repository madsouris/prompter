import type { ScriptToken } from './script'

export interface Alignment {
  wordIndex: number
  startWordIndex: number
  score: number
}

const PATTERN_TAIL = 14
const WINDOW_BEHIND = 32
const WINDOW_AHEAD = 240
const GAP_SCRIPT = -0.58
const GAP_SPOKEN = -0.82
const MISMATCH = -1.15
const ANCHOR_PENALTY = 0.055

function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (a.length === 0) return b.length
  if (b.length === 0) return a.length

  let previous = new Array<number>(b.length + 1)
  let current = new Array<number>(b.length + 1)

  for (let j = 0; j <= b.length; j += 1) previous[j] = j

  for (let i = 1; i <= a.length; i += 1) {
    current[0] = i
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost)
    }
    const swap = previous
    previous = current
    current = swap
  }

  return previous[b.length]
}

export function wordSimilarity(a: string, b: string): number {
  if (!a || !b) return 0
  if (a === b) return 1
  if (a.length < 4 || b.length < 4) return 0

  const distance = levenshtein(a, b)
  return 1 - distance / Math.max(a.length, b.length)
}

function tokenScore(spoken: string, scripted: string): number {
  if (spoken === scripted) return 2.4

  const similarity = wordSimilarity(spoken, scripted)
  if (similarity >= 0.74) return 0.9 + similarity * 0.9

  return MISMATCH
}

interface Candidate {
  token: ScriptToken
}

/**
 * Semi-global fuzzy alignment. The recognizer gives us a rolling tail of
 * spoken words; we slide that tail over a local window of the script and keep
 * the best-scoring ending. Anchor and gap penalties stop a repeated phrase
 * elsewhere in the script from stealing the position.
 */
export function alignSpokenToScript(
  spoken: string[],
  words: ScriptToken[],
  cursor: number,
): Alignment | null {
  const pattern = spoken
    .map((word) => word.trim().toLocaleLowerCase())
    .filter(Boolean)
    .slice(-PATTERN_TAIL)

  if (pattern.length === 0 || words.length === 0) return null

  const windowStart = Math.max(0, cursor - WINDOW_BEHIND)
  const windowEnd = Math.min(words.length, cursor + WINDOW_AHEAD)
  const candidates: Candidate[] = []

  for (let index = windowStart; index < windowEnd; index += 1) {
    const word = words[index]
    if (word.norm) candidates.push({ token: word })
  }

  if (candidates.length === 0) return null

  const n = candidates.length
  const m = pattern.length
  const scores: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(Number.NEGATIVE_INFINITY),
  )
  const starts: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  )

  for (let j = 0; j <= n; j += 1) {
    scores[0][j] = 0
    starts[0][j] = j
  }

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const match = scores[i - 1][j - 1] + tokenScore(pattern[i - 1], candidates[j - 1].token.norm)
      const skipSpoken = scores[i - 1][j] + GAP_SPOKEN
      const skipScript = scores[i][j - 1] + GAP_SCRIPT

      let best = match
      let start = starts[i - 1][j - 1]

      if (skipSpoken > best) {
        best = skipSpoken
        start = starts[i - 1][j]
      }

      if (skipScript > best) {
        best = skipScript
        start = starts[i][j - 1]
      }

      scores[i][j] = best
      starts[i][j] = start
    }
  }

  const minimumScore = Math.max(1.35, m * 0.62)
  let bestIndex = -1
  let bestScore = Number.NEGATIVE_INFINITY

  for (let j = 1; j <= n; j += 1) {
    const localStart = starts[m][j]
    const startToken = candidates[Math.min(localStart, n - 1)]
    const endToken = candidates[j - 1]
    const anchorDistance = Math.abs(startToken.token.index - cursor)
    const score = scores[m][j] - anchorDistance * ANCHOR_PENALTY
    const isUseful = endToken.token.index >= cursor - 2

    if (isUseful && score > bestScore) {
      bestScore = score
      bestIndex = j
    }
  }

  if (bestIndex < 0 || bestScore < minimumScore) return null

  const localStart = starts[m][bestIndex]
  return {
    wordIndex: candidates[bestIndex - 1].token.index,
    startWordIndex: candidates[Math.min(localStart, n - 1)].token.index,
    score: bestScore,
  }
}

export function findSegmentIndexForWord(
  segments: { words: ScriptToken[] }[],
  wordIndex: number,
): number {
  if (segments.length === 0) return 0

  let low = 0
  let high = segments.length - 1

  while (low <= high) {
    const middle = Math.floor((low + high) / 2)
    const segment = segments[middle]
    const first = segment.words[0]?.index ?? Number.POSITIVE_INFINITY
    const last = segment.words[segment.words.length - 1]?.index ?? Number.NEGATIVE_INFINITY

    if (wordIndex < first) {
      high = middle - 1
    } else if (wordIndex > last) {
      low = middle + 1
    } else {
      return middle
    }
  }

  return Math.min(Math.max(low, 0), segments.length - 1)
}
