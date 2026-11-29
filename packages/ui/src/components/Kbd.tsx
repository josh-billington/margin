import type { HTMLAttributes } from 'react'
import './Kbd.css'

/** A keyboard shortcut as macOS writes it ("⌘K"), muted and in the UI font. */
export function Kbd(props: HTMLAttributes<HTMLElement>) {
	return <kbd {...props} />
}
