import './Avatar.css'

export interface AvatarProps {
  name: string
  emoji?: string
  size?: 'sm' | 'md' | 'lg'
}

export function Avatar({ name, emoji, size = 'md' }: AvatarProps) {
  return (
    <span className={`avatar avatar--${size}`} aria-hidden="true" title={name}>
      {emoji ?? name.slice(0, 1)}
    </span>
  )
}
