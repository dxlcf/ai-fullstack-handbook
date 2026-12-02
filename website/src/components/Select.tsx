import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { IconCheck, IconChevronDown } from './Icons.tsx'

export type SelectOption = {
  value: string
  label: string
  dotClass?: string
  muted?: boolean
}

type Props = {
  id?: string
  ariaLabel?: string
  value: string
  options: readonly SelectOption[]
  disabled?: boolean
  className?: string
  onChange: (value: string) => void
}

export default function Select({
  id,
  ariaLabel,
  value,
  options,
  disabled = false,
  className = '',
  onChange,
}: Props) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listboxId = useId()
  const selectedIndex = options.findIndex((opt) => opt.value === value)
  const selected = selectedIndex >= 0 ? options[selectedIndex] : options[0]

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (disabled && open) setOpen(false)
  }, [disabled, open])

  function toggle() {
    if (disabled) return
    setOpen((prev) => {
      const next = !prev
      if (next) setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0)
      return next
    })
  }

  function pick(nextValue: string) {
    onChange(nextValue)
    setOpen(false)
    triggerRef.current?.focus()
  }

  function onTriggerKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (disabled || !options.length) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) {
        setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0)
        setOpen(true)
        return
      }
      const delta = e.key === 'ArrowDown' ? 1 : -1
      setActiveIndex((i) => (i + delta + options.length) % options.length)
    } else if (e.key === 'Home' && open) {
      e.preventDefault()
      setActiveIndex(0)
    } else if (e.key === 'End' && open) {
      e.preventDefault()
      setActiveIndex(options.length - 1)
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (open && activeIndex >= 0 && options[activeIndex]) {
        e.preventDefault()
        pick(options[activeIndex].value)
      }
    } else if (e.key === 'Tab' && open) {
      setOpen(false)
    }
  }

  return (
    <div ref={rootRef} className={'custom-select ' + (open ? 'is-open ' : '') + className}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="custom-select-trigger"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={toggle}
        onKeyDown={onTriggerKeyDown}
      >
        <span className="custom-select-value">
          {selected?.dotClass && <span className={'custom-select-dot ' + selected.dotClass} aria-hidden="true" />}
          <span className={'custom-select-text' + (selected?.muted ? ' is-placeholder' : '')}>{selected?.label ?? ''}</span>
        </span>
        <IconChevronDown size={15} className="custom-select-chevron" />
      </button>

      {open && (
        <ul id={listboxId} className="custom-select-menu" role="listbox" aria-label={ariaLabel}>
          {options.map((opt, idx) => {
            const isSelected = opt.value === value
            const isActive = idx === activeIndex
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                className={
                  'custom-select-option' +
                  (isSelected ? ' is-selected' : '') +
                  (isActive ? ' is-active' : '')
                }
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(opt.value)}
              >
                <span className="custom-select-option-label">
                  {opt.dotClass && <span className={'custom-select-dot ' + opt.dotClass} aria-hidden="true" />}
                  <span>{opt.label}</span>
                </span>
                {isSelected && <IconCheck size={14} className="custom-select-check" />}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
