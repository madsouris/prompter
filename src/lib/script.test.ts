import { describe, expect, it } from 'vitest'
import { normalizeToken, parseScript, splitLongSentence, formatDuration } from './script'

const options = { smartLineBreaks: true, maxLineWords: 20 }

describe('normalizeToken', () => {
  it('strips punctuation, case, and accents', () => {
    expect(normalizeToken('Écoute,')).toBe('ecoute')
    expect(normalizeToken('“Don’t”')).toBe('dont')
    expect(normalizeToken('—')).toBe('')
  })
})

describe('parseScript', () => {
  it('turns a paragraph into readable sentence lines', () => {
    const parsed = parseScript(
      'Good evening. The room is yours. This is Prompter, a quiet instrument for saying the thing you came to say.',
      options,
    )

    expect(parsed.wordCount).toBe(20)
    expect(parsed.sentenceCount).toBe(3)
    expect(parsed.segments).toHaveLength(3)
    expect(parsed.segments[0].text).toBe('Good evening.')
    expect(parsed.words[0].index).toBe(0)
    expect(parsed.words.at(-1)?.index).toBe(19)
  })

  it('keeps paragraph pauses while flattening line breaks', () => {
    const parsed = parseScript('First thought.\n\nSecond thought.\nWith a wrapped line.', options)
    expect(parsed.paragraphs).toHaveLength(2)
    expect(parsed.paragraphs[0].segments).toHaveLength(1)
    expect(parsed.paragraphs[1].segments).toHaveLength(2)
  })

  it('splits an overlong sentence at clauses', () => {
    const sentence =
      'When the lights come up, take a breath, find the first face in the room, and remember that the words are already written for you.'
    const lines = splitLongSentence(sentence, 12)
    expect(lines.length).toBeGreaterThan(1)
    expect(lines.every((line) => line.split(/\s+/).length <= 12)).toBe(true)
    expect(lines.join(' ')).toContain('take a breath')
  })

  it('returns an empty structure for blank input', () => {
    const parsed = parseScript('   \n ', options)
    expect(parsed.isEmpty).toBe(true)
    expect(parsed.words).toHaveLength(0)
    expect(parsed.readingSeconds).toBe(0)
  })

  it('can leave sentence lines unbroken', () => {
    const sentence = 'One long sentence with commas, asides, and clauses that would normally be split into a few pieces by the parser.'
    const parsed = parseScript(sentence, { smartLineBreaks: false, maxLineWords: 10 })
    expect(parsed.segments).toHaveLength(1)
    expect(parsed.segments[0].text).toBe(sentence)
  })
})

describe('formatDuration', () => {
  it('formats seconds as m:ss', () => {
    expect(formatDuration(0)).toBe('0:00')
    expect(formatDuration(65)).toBe('1:05')
  })
})
