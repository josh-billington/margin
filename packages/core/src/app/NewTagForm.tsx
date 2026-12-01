import { Button, ColorChoices, TextField } from '@margin/ui'
import { paletteColorSchema } from '@shared/study/types'
import { useState } from 'react'
import type { PaletteColor } from '@shared/study/types'
import { newTagCompact, newTagName } from './NewTagForm.css'

/**
 * The one form for making a tag: a name field, the colour swatches, and a primary button.
 * `stacked` (the sidebar's New tag popover): a labelled field, swatches, then the button.
 * `compact` (a row of the canvas tag popover): the field and a short button side by side, the
 * swatches under them, so it fits where the New tag row was.
 */
export function NewTagForm({
	layout,
	submitLabel,
	onCreate,
}: {
	layout: 'stacked' | 'compact'
	submitLabel: string
	onCreate: (name: string, color: PaletteColor) => void
}) {
	const [name, setName] = useState('')
	const [color, setColor] = useState<PaletteColor>('sky')
	const field = (
		<TextField
			autoFocus
			value={name}
			placeholder={layout === 'compact' ? 'Tag name' : undefined}
			aria-label={layout === 'compact' ? 'Name' : undefined}
			onChange={(event) => setName(event.target.value)}
		/>
	)
	const submit = (
		<Button variant="primary" type="submit" disabled={!name.trim()}>
			{submitLabel}
		</Button>
	)
	return (
		<form
			className={layout === 'compact' ? newTagCompact : undefined}
			onSubmit={(event) => {
				event.preventDefault()
				if (!name.trim()) return
				onCreate(name.trim(), color)
				setName('')
			}}
		>
			{layout === 'compact' ? (
				<div className={newTagName}>
					{field}
					{submit}
				</div>
			) : (
				<label>
					Name
					{field}
				</label>
			)}
			<ColorChoices
				colors={paletteColorSchema.options}
				label="Tag colour"
				value={color}
				onChange={setColor}
			/>
			{layout === 'stacked' && submit}
		</form>
	)
}
