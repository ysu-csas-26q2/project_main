import type { ReactNode } from 'react'
import './Card.css'

export interface CardProps {
  title?: ReactNode
  /** 제목 우측 보조 정보 */
  aside?: ReactNode
  padded?: boolean
  className?: string
  children: ReactNode
}

export function Card({
  title,
  aside,
  padded = true,
  className = '',
  children,
}: CardProps) {
  return (
    <section className={`card ${padded ? 'card--padded' : ''} ${className}`}>
      {(title || aside) && (
        <header className="card__header">
          {title && <h3 className="card__title">{title}</h3>}
          {aside && <div className="card__aside">{aside}</div>}
        </header>
      )}
      {children}
    </section>
  )
}
