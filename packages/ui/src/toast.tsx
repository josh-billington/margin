import { Toaster as Sonner, toast } from 'sonner'
import { button } from './components/Button.css'

/*
 * Toasts, as their own entry (`@margin/ui/toast`): state code calls toast() far from any component,
 * and tests mock this one module without touching the rest of the package.
 */
export { toast }

/** The app's toaster: bottom right, clear of the toolbar, with the app's buttons. */
export function Toaster({ theme }: { theme: 'light' | 'dark' }) {
	return (
		<Sonner
			theme={theme}
			position="bottom-right"
			offset={{ bottom: 72, right: 16 }}
			toastOptions={{
				classNames: {
					actionButton: `button button-primary ${button({ variant: 'primary' })}`,
					cancelButton: `button ${button({ variant: 'plain' })}`,
				},
			}}
		/>
	)
}
