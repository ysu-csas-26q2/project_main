import { useCallback } from 'react'
import './RangeSlider.css'

export interface RangeSliderProps {
  min: number
  max: number
  step: number
  /** [하한, 상한] */
  value: [number, number]
  onChange: (value: [number, number]) => void
  ariaLabelMin: string
  ariaLabelMax: string
  /** 핸들 사이 최소 간격 */
  minGap?: number
}

/**
 * 두 개의 native range input 을 겹쳐 만든 이중 슬라이더.
 * 트랙은 가상 요소로 그리고, input 은 투명하게 만들어 thumb 만 노출한다.
 */
export function RangeSlider({
  min,
  max,
  step,
  value,
  onChange,
  ariaLabelMin,
  ariaLabelMax,
  minGap = step,
}: RangeSliderProps) {
  const [low, high] = value
  const toPercent = useCallback(
    (n: number) => ((n - min) / (max - min)) * 100,
    [min, max],
  )

  return (
    <div className="range">
      <div className="range__track">
        <div
          className="range__fill"
          style={{
            left: `${toPercent(low)}%`,
            right: `${100 - toPercent(high)}%`,
          }}
        />
      </div>
      <input
        type="range"
        className="range__input range__input--low"
        aria-label={ariaLabelMin}
        min={min}
        max={max}
        step={step}
        value={low}
        onChange={(e) => {
          const next = Math.min(Number(e.target.value), high - minGap)
          onChange([next, high])
        }}
      />
      <input
        type="range"
        className="range__input range__input--high"
        aria-label={ariaLabelMax}
        min={min}
        max={max}
        step={step}
        value={high}
        onChange={(e) => {
          const next = Math.max(Number(e.target.value), low + minGap)
          onChange([low, next])
        }}
      />
    </div>
  )
}
