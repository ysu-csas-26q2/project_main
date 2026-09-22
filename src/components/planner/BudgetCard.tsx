import { formatWon, formatWonSuffix } from '@/lib/format'
import type { BudgetLine } from '@/types'
import './BudgetCard.css'

export interface BudgetCardProps {
  lines: BudgetLine[]
  travelerCount: number
}

/** N인 총 예상 예산 */
export function BudgetCard({ lines, travelerCount }: BudgetCardProps) {
  const total = lines.reduce((sum, line) => sum + line.amount, 0)
  const max = Math.max(...lines.map((line) => line.amount), 1)

  return (
    <section className="budget">
      <header className="budget__header">
        <span className="budget__label">{travelerCount}인 총 예상 예산</span>
        <strong className="budget__total">{formatWon(total)}</strong>
      </header>

      <ul className="budget__lines">
        {lines.map((line) => (
          <li className="budget__line" key={line.id}>
            <span className="budget__line-top">
              <span className="budget__icon" aria-hidden="true">
                {line.icon}
              </span>
              <span className="budget__name">{line.label}</span>
              <span className="budget__amount">{formatWonSuffix(line.amount)}</span>
            </span>
            <span className="budget__bar" aria-hidden="true">
              <span
                className="budget__bar-fill"
                style={{ width: `${(line.amount / max) * 100}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
