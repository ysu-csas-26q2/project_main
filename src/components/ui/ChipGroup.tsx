import './ChipGroup.css'

export interface ChipOption<T extends string> {
  value: T
  label: string
}

export interface ChipGroupProps<T extends string> {
  options: ChipOption<T>[]
  /** 선택된 값들 (복수 선택) */
  value: T[]
  onChange: (value: T[]) => void
  ariaLabel: string
  /** 최소 1개는 선택된 상태를 유지할지 */
  requireOne?: boolean
}

export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  requireOne = false,
}: ChipGroupProps<T>) {
  const toggle = (option: T) => {
    if (value.includes(option)) {
      if (requireOne && value.length === 1) return
      onChange(value.filter((v) => v !== option))
      return
    }
    onChange([...value, option])
  }

  return (
    <div className="chip-group" role="group" aria-label={ariaLabel}>
      {options.map((option) => {
        const selected = value.includes(option.value)
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            className={`chip ${selected ? 'is-selected' : ''}`}
            onClick={() => toggle(option.value)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
