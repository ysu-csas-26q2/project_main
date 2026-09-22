import { Badge } from '@/components/ui'
import type { TrainInfo } from '@/types'
import './TrainCard.css'

export interface TrainCardProps {
  train: TrainInfo
}

/** KTX 실시간 조회 카드 */
export function TrainCard({ train }: TrainCardProps) {
  return (
    <section className="train">
      <header className="train__header">
        <h2 className="train__title">
          <span aria-hidden="true">🚅</span> KTX 실시간 조회
        </h2>
        <Badge tone="success">{train.status}</Badge>
      </header>

      <div className="train__legs">
        <div className="train__leg">
          <span className="train__station">{train.fromStation}</span>
          <span className="train__time">{train.departure}</span>
        </div>

        <div className="train__path" aria-hidden="true">
          <span className="train__duration">{train.duration}</span>
          <span className="train__line" />
          <span className="train__no">{train.trainNo}</span>
        </div>

        <div className="train__leg train__leg--end">
          <span className="train__station">{train.toStation}</span>
          <span className="train__time">{train.arrival}</span>
        </div>
      </div>

      <footer className="train__transfer">
        <span className="train__transfer-label">
          <span aria-hidden="true">🚇</span> {train.transfer}
        </span>
        <span className="train__transfer-detail">{train.transferDetail}</span>
      </footer>
    </section>
  )
}
