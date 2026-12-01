import { swatch } from './Swatch.css'

/** A small colour dot beside a tag's name, drawn from the token of the same name (`--sky`). Decorative. */
export function Swatch({ color }: { color: string }) {
	return (
		<span
			className={`tag-swatch ${swatch}`}
			style={{ background: `var(--${color})` }}
			aria-hidden="true"
		/>
	)
}
