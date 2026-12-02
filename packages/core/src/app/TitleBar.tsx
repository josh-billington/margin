import { cx, Icon, IconButton, TextField } from '@margin/ui'
import { useState } from 'react'
import { SaveIndicator } from './SaveIndicator'
import type { SaveState } from './SaveIndicator'
import { runCommand, shortcutFor, titleFor } from './commands'
import { useUiStore } from './uiStore'
import { titleActions, titleBar, titleInput, titleLeading } from './TitleBar.css'

interface TitleBarProps {
	onRename?: (title: string) => void
	onRetry?: () => void
	onSaveCopy?: () => void
	title: string
	saveState?: SaveState
}

/** Reads as a window title; commits on blur or Enter and reverts on Escape. */
export function TitleField({ title, onRename }: { title: string; onRename?: (title: string) => void }) {
	const [value, setValue] = useState(title)
	return (
		<TextField
			bare
			className={cx(titleInput, 'title-input')}
			aria-label="Study title"
			disabled={!onRename}
			value={value}
			spellCheck={false}
			onChange={(event) => setValue(event.target.value)}
			onFocus={(event) => event.currentTarget.select()}
			onBlur={() => {
				const next = value.trim()
				if (next && next !== title) onRename?.(next)
				else setValue(title)
			}}
			onKeyDown={(event) => {
				if (event.key === 'Enter') event.currentTarget.blur()
				else if (event.key === 'Escape') {
					setValue(title)
					event.currentTarget.blur()
				}
			}}
		/>
	)
}

export function TitleBar({ title, onRename, onRetry, onSaveCopy, saveState }: TitleBarProps) {
	const sidebarOpen = useUiStore((state) => state.sidebarOpen)
	return (
		<header className={cx(titleBar, 'title-bar')}>
			<div className={titleLeading}>
				<IconButton
					label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
					shortcut={shortcutFor('sidebar.toggle')}
					onClick={() => runCommand('sidebar.toggle')}
					aria-expanded={sidebarOpen}
					aria-controls="sidebar"
				>
					<Icon name="panel-left" size="lg" />
				</IconButton>
			</div>
			<h1>
				<TitleField key={title} title={title} onRename={onRename} />
			</h1>
			<div className={titleActions}>
				{saveState && <SaveIndicator state={saveState} onRetry={onRetry} onSaveCopy={onSaveCopy} />}
				<IconButton
					label={titleFor('bible.search')}
					shortcut={shortcutFor('bible.search')}
					onClick={() => runCommand('bible.search')}
				>
					<Icon name="search" size="lg" />
				</IconButton>
				<IconButton
					label={titleFor('palette.toggle')}
					shortcut={shortcutFor('palette.toggle')}
					onClick={() => runCommand('palette.toggle')}
				>
					<Icon name="command" size="lg" />
				</IconButton>
				<IconButton
					label={titleFor('settings.open')}
					shortcut={shortcutFor('settings.open')}
					onClick={() => runCommand('settings.open')}
				>
					<Icon name="settings" size="lg" />
				</IconButton>
			</div>
		</header>
	)
}
