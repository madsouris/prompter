import { useId, type CSSProperties } from 'react'
import { AlignCenter, AlignLeft } from 'lucide-react'
import { FONT_LABELS, FONT_STACKS } from '../lib/constants'
import type { ReadingFont, TextAlign } from '../types'

interface RangeFieldProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  display: string
  onChange: (value: number) => void
}

export function RangeField({ label, value, min, max, step, display, onChange }: RangeFieldProps) {
  const id = useId()
  const progress = ((value - min) / (max - min)) * 100

  return (
    <label className="slider-field" htmlFor={id}>
      <span className="slider-label">
        <span>{label}</span>
        <output htmlFor={id}>{display}</output>
      </span>
      <input
        id={id}
        className="range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ '--range-progress': `${progress}%` } as CSSProperties}
      />
    </label>
  )
}

interface ToggleProps {
  label: string
  on: boolean
  onChange: (on: boolean) => void
  disabled?: boolean
}

export function Toggle({ label, on, onChange, disabled = false }: ToggleProps) {
  return (
    <button
      type="button"
      className="toggle"
      role="switch"
      aria-checked={on}
      data-on={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
    >
      <span className="toggle__track" aria-hidden="true">
        <span className="toggle__thumb" />
      </span>
      <span>{label}</span>
    </button>
  )
}

interface TypefaceControlProps {
  value: ReadingFont
  onChange: (value: ReadingFont) => void
}

const TYPEFACES: ReadingFont[] = ['serif', 'sans', 'mono']

export function TypefaceControl({ value, onChange }: TypefaceControlProps) {
  return (
    <div className="typeface" role="group" aria-label="Reading typeface">
      {TYPEFACES.map((face) => (
        <button
          key={face}
          type="button"
          data-active={value === face}
          aria-pressed={value === face}
          onClick={() => onChange(face)}
        >
          <span className="typeface__sample" style={{ fontFamily: FONT_STACKS[face] }}>
            Aa
          </span>
          <span className="typeface__name">{FONT_LABELS[face]}</span>
        </button>
      ))}
    </div>
  )
}

interface AlignControlProps {
  value: TextAlign
  onChange: (value: TextAlign) => void
}

export function AlignControl({ value, onChange }: AlignControlProps) {
  return (
    <div className="align-toggle" role="group" aria-label="Text alignment">
      <button
        type="button"
        data-active={value === 'left'}
        aria-pressed={value === 'left'}
        aria-label="Align left"
        onClick={() => onChange('left')}
      >
        <AlignLeft size={13} strokeWidth={1.7} />
      </button>
      <button
        type="button"
        data-active={value === 'center'}
        aria-pressed={value === 'center'}
        aria-label="Align center"
        onClick={() => onChange('center')}
      >
        <AlignCenter size={13} strokeWidth={1.7} />
      </button>
    </div>
  )
}
