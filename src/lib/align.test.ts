import { describe, expect, it } from 'vitest'
import { alignSpokenToScript, findSegmentIndexForWord, wordSimilarity } from './align'
import { parseScript } from './script'

const parsed = parseScript(
  'Good evening. The room is yours. This is Prompter, a quiet instrument for saying the thing you came to say.',
  { smartLineBreaks: true, maxLineWords: 20 },
)

describe('alignSpokenToScript', () => {
  it('finds the last spoken word in the script', () => {
    const result = alignSpokenToScript(['good', 'evening', 'the', 'room', 'is', 'yours'], parsed.words, 0)
    expect(result?.wordIndex).toBe(5)
  })

  it('moves forward from the cursor and tolerates a misheard word', () => {
    const result = alignSpokenToScript(['this', 'is', 'promter'], parsed.words, 6)
    expect(result?.wordIndex).toBe(8)
  })

  it('does not leap to a repeated phrase later in the script', () => {
    const repeated = parseScript('go now go now go now', { smartLineBreaks: false, maxLineWords: 20 })
    const result = alignSpokenToScript(['go', 'now'], repeated.words, 0)
    expect(result?.wordIndex).toBe(1)
  })

  it('returns null for empty speech', () => {
    expect(alignSpokenToScript([], parsed.words, 0)).toBeNull()
  })
})

describe('wordSimilarity', () => {
  it('scores close recognitions high and unrelated words low', () => {
    expect(wordSimilarity('prompter', 'promter')).toBeGreaterThan(0.8)
    expect(wordSimilarity('prompter', 'banana')).toBeLessThan(0.4)
  })
})

describe('findSegmentIndexForWord', () => {
  it('locates the line that owns a word', () => {
    expect(findSegmentIndexForWord(parsed.segments, 0)).toBe(0)
    expect(findSegmentIndexForWord(parsed.segments, 5)).toBe(1)
    expect(findSegmentIndexForWord(parsed.segments, 22)).toBe(2)
  })
})
