export interface ScriptToken {
  raw: string
  norm: string
  index: number
}

export interface ScriptSegment {
  id: string
  text: string
  words: ScriptToken[]
  paragraphIndex: number
}

export interface ScriptParagraph {
  index: number
  segments: ScriptSegment[]
}

export interface ParsedScript {
  paragraphs: ScriptParagraph[]
  segments: ScriptSegment[]
  words: ScriptToken[]
  wordCount: number
  sentenceCount: number
  characterCount: number
  readingSeconds: number
  isEmpty: boolean
}

export interface ParseOptions {
  smartLineBreaks: boolean
  maxLineWords: number
}

const WORD_PATTERN = /\S+/g

export function normalizeToken(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[’'\u2018\u2019`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '')
}

export function tokenizeWords(text: string, startIndex = 0): ScriptToken[] {
  const tokens: ScriptToken[] = []
  let match: RegExpExecArray | null
  WORD_PATTERN.lastIndex = 0

  while ((match = WORD_PATTERN.exec(text)) !== null) {
    tokens.push({
      raw: match[0],
      norm: normalizeToken(match[0]),
      index: startIndex + tokens.length,
    })
  }

  return tokens
}

function countWords(text: string): number {
  const matches = text.trim().match(WORD_PATTERN)
  return matches ? matches.length : 0
}

function splitSentences(text: string): string[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return []

  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    try {
      const segmenter = new Intl.Segmenter(undefined, { granularity: 'sentence' })
      return Array.from(segmenter.segment(clean), (part) => part.segment.trim()).filter(Boolean)
    } catch {
      // Fall back to the punctuation splitter below.
    }
  }

  return (clean.match(/[^.!?…]+(?:[.!?…]+|$)/g) ?? [clean])
    .map((sentence) => sentence.trim())
    .filter(Boolean)
}

function splitByWords(text: string, maxWords: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  const chunks: string[] = []

  for (let index = 0; index < words.length; index += maxWords) {
    chunks.push(words.slice(index, index + maxWords).join(' '))
  }

  return chunks
}

/**
 * Keep sentences intact by default, but break unwieldy sentences at clause
 * punctuation before falling back to a hard word limit. This is what turns a
 * wall of pasted copy into calm, readable prompter lines.
 */
export function splitLongSentence(sentence: string, maxWords: number): string[] {
  const safeMax = Math.max(8, Math.round(maxWords))
  if (countWords(sentence) <= safeMax) return [sentence.trim()]

  const clauses = sentence
    .split(/(?<=[,;:—–])\s+/u)
    .map((clause) => clause.trim())
    .filter(Boolean)

  const pieces: string[] = []
  let current = ''

  const pushCurrent = () => {
    if (current.trim()) pieces.push(current.trim())
    current = ''
  }

  for (const clause of clauses) {
    if (countWords(clause) > safeMax) {
      pushCurrent()
      pieces.push(...splitByWords(clause, safeMax))
      continue
    }

    const candidate = current ? `${current} ${clause}` : clause
    if (countWords(candidate) <= safeMax) {
      current = candidate
    } else {
      pushCurrent()
      current = clause
    }
  }

  pushCurrent()

  return pieces.length > 0 ? pieces : splitByWords(sentence, safeMax)
}

export function parseScript(text: string, options: ParseOptions): ParsedScript {
  const normalized = text.replace(/\r\n?/g, '\n').trim()
  const paragraphs: ScriptParagraph[] = []
  const segments: ScriptSegment[] = []
  const words: ScriptToken[] = []
  let sentenceCount = 0
  let paragraphIndex = 0

  if (!normalized) {
    return {
      paragraphs,
      segments,
      words,
      wordCount: 0,
      sentenceCount: 0,
      characterCount: 0,
      readingSeconds: 0,
      isEmpty: true,
    }
  }

  const blocks = normalized.split(/\n{2,}/)

  for (const block of blocks) {
    const sentences = splitSentences(block)
    if (sentences.length === 0) continue

    const paragraph: ScriptParagraph = { index: paragraphIndex, segments: [] }
    sentenceCount += sentences.length

    for (const sentence of sentences) {
      const lines = options.smartLineBreaks
        ? splitLongSentence(sentence, options.maxLineWords)
        : [sentence.trim()]

      for (const line of lines) {
        const textLine = line.trim()
        if (!textLine) continue

        const lineWords = tokenizeWords(textLine, words.length)
        const segment: ScriptSegment = {
          id: `p${paragraphIndex}-s${paragraph.segments.length}`,
          text: textLine,
          words: lineWords,
          paragraphIndex,
        }

        words.push(...lineWords)
        paragraph.segments.push(segment)
        segments.push(segment)
      }
    }

    if (paragraph.segments.length > 0) {
      paragraphs.push(paragraph)
      paragraphIndex += 1
    }
  }

  const wordCount = words.length
  const characterCount = Array.from(text).length
  const readingSeconds = Math.max(1, Math.round((wordCount / 145) * 60))

  return {
    paragraphs,
    segments,
    words,
    wordCount,
    sentenceCount,
    characterCount,
    readingSeconds,
    isEmpty: segments.length === 0,
  }
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export function estimateReadingSeconds(text: string): number {
  return Math.max(1, Math.round((countWords(text) / 145) * 60))
}
