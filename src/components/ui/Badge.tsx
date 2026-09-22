import type { ReactNode } from 'react'
import './Badge.css'

export type BadgeTone = 'brand' | 'neutral' | 'success' | 'info' | 'warning' | 'danger'

export interface BadgeProps {
  tone?: BadgeTone
  children: ReactNode
  className?: string
}

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return <span className={`badge badge--${tone} ${className}`}>{children}</span>
}
