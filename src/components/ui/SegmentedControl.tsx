import './SegmentedControl.css'

export interface SegmentOption<T extends string | number> {
  value: T
  label: string
}

export interface SegmentedControlProps<T extends string | number> {
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  /** 스크린리더용 그룹 이름 */
  ariaLabel: string
  size?: 'sm' | 'md'
  /** 컨테이너 폭을 꽉 채울지 */
  stretch?: boolean
}

export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  stretch = false,
}: SegmentedControlProps<T>) {
  return (
    <div
      className={`segmented segmented--${size} ${stretch ? 'segmented--stretch' : ''}`}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          className={`segmented__item ${option.value === value ? 'is-active' : ''}`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
