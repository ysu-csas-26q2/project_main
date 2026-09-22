import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import './Checkbox.css'

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode
  error?: string
}

export function Checkbox({ label, error, id, className = '', ...rest }: CheckboxProps) {
  const autoId = useId()
  const inputId = id ?? autoId

  return (
    <div className={`checkbox-wrap ${className}`}>
      <label className="checkbox" htmlFor={inputId}>
        <input id={inputId} type="checkbox" className="checkbox__input" {...rest} />
        <span className="checkbox__box" aria-hidden="true" />
        <span className="checkbox__label">{label}</span>
      </label>
      {error && <p className="checkbox__error">{error}</p>}
    </div>
  )
}
