import { Card } from '@/components/ui'
import type { ChecklistItem } from '@/types'
import './ChecklistCard.css'

export interface ChecklistCardProps {
  items: ChecklistItem[]
}

/** 여행 전 꼭 확인해요 */
export function ChecklistCard({ items }: ChecklistCardProps) {
  return (
    <Card title="여행 전 꼭 확인해요">
      <ul className="checklist">
        {items.map((item) => (
          <li className="checklist__item" key={item.id}>
            <span className="checklist__icon" aria-hidden="true">
              {item.icon}
            </span>
            <span className="checklist__category">{item.category}</span>
            <span className="checklist__text">{item.text}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
