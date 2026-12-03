import { AlignCenter, AlignLeft } from 'lucide-react'
import { SegmentedControl, Slider, Switch } from 'glisse'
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
  return (
    <div className="slider-field">
      <span className="slider-label">
        <span>{label}</span>
        <output>{display}</output>
      </span>
      <Slider
        aria-label={label}
        value={value}
        min={min}
        max={max}
        step={step}
        onValueChange={onChange}
      />
    </div>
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
    <label className="toggle">
      <span>{label}</span>
      <Switch
        aria-label={label}
        checked={on}
        onCheckedChange={onChange}
        disabled={disabled}
      />
    </label>
  )
}

interface TypefaceControlProps {
  value: ReadingFont
  onChange: (value: ReadingFont) => void
}

const TYPEFACE_ITEMS = [
  {
    value: 'serif',
    label: (
      <>
        <span className="typeface__sample" style={{ fontFamily: FONT_STACKS.serif }}>Aa</span>
        <span className="typeface__name">{FONT_LABELS.serif}</span>
      </>
    ),
  },
  {
    value: 'sans',
    label: (
      <>
        <span className="typeface__sample" style={{ fontFamily: FONT_STACKS.sans }}>Aa</span>
        <span className="typeface__name">{FONT_LABELS.sans}</span>
      </>
    ),
  },
  {
    value: 'mono',
    label: (
      <>
        <span className="typeface__sample" style={{ fontFamily: FONT_STACKS.mono }}>Aa</span>
        <span className="typeface__name">{FONT_LABELS.mono}</span>
      </>
    ),
  },
]

export function TypefaceControl({ value, onChange }: TypefaceControlProps) {
  return (
    <SegmentedControl
      aria-label="Reading typeface"
      className="typeface"
      items={TYPEFACE_ITEMS}
      value={value}
      onValueChange={(next) => onChange(next as ReadingFont)}
    />
  )
}

interface AlignControlProps {
  value: TextAlign
  onChange: (value: TextAlign) => void
}

const ALIGN_ITEMS = [
  {
    value: 'left',
    label: (
      <>
        <AlignLeft size={14} strokeWidth={1.8} aria-hidden="true" />
        <span className="sr-only">Align left</span>
      </>
    ),
  },
  {
    value: 'center',
    label: (
      <>
        <AlignCenter size={14} strokeWidth={1.8} aria-hidden="true" />
        <span className="sr-only">Align center</span>
      </>
    ),
  },
]

export function AlignControl({ value, onChange }: AlignControlProps) {
  return (
    <SegmentedControl
      aria-label="Text alignment"
      className="align-toggle"
      items={ALIGN_ITEMS}
      value={value}
      onValueChange={(next) => onChange(next as TextAlign)}
    />
  )
}
