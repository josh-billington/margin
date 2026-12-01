import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect } from 'react'
import { Button } from './components/Button'
import { Toaster, toast } from './toast'

function Example() {
	return (
		<>
			<div style={{ display: 'flex', gap: 'var(--space-4)' }}>
				<Button onClick={() => toast('Study saved')}>Message</Button>
				<Button onClick={() => toast.error('Margin couldn’t save')}>Error</Button>
				<Button
					onClick={() =>
						toast('Highlight removed', { action: { label: 'Undo', onClick: () => {} } })
					}
				>
					With action
				</Button>
			</div>
			<Toaster theme={document.documentElement.dataset.appearance === 'light' ? 'light' : 'dark'} />
		</>
	)
}

/** Each kind already up, and kept up, so their resting styles can be checked without pressing. */
function Shown() {
	useEffect(() => {
		const ids = [
			toast('Study saved', { duration: Infinity }),
			toast.error('Margin couldn’t save', {
				description: 'The folder is read-only.',
				duration: Infinity,
			}),
			toast('Highlight removed', {
				duration: Infinity,
				action: { label: 'Undo', onClick: () => {} },
				cancel: { label: 'Dismiss', onClick: () => {} },
			}),
		]
		return () => {
			for (const id of ids) toast.dismiss(id)
		}
	}, [])
	return (
		<Toaster theme={document.documentElement.dataset.appearance === 'light' ? 'light' : 'dark'} />
	)
}

const meta = {
	title: 'Floating/Toast',
	component: Toaster,
	parameters: { layout: 'fullscreen' },
	args: { theme: 'dark' },
} satisfies Meta<typeof Toaster>
export default meta
type Story = StoryObj<typeof meta>

/** Press a button; toasts stack in the bottom right, clear of the toolbar. */
export const Kinds: Story = { render: () => <Example /> }

/** Three toasts held open: a message, an error with a description, and one with both buttons. */
export const Open: Story = { render: () => <Shown /> }
