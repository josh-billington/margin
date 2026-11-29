import { ErrorBoundary } from './app/ErrorBoundary'
import { AppProviders } from './app/AppProviders'
import { AppShell } from './app/AppShell'
import { DialogsHost } from './app/DialogsHost'
import { useAppBootstrap } from './app/useAppBootstrap'
import { useGlobalShortcuts } from './app/useGlobalShortcuts'
import { dialogError } from './app/ErrorBoundary.css'

export function App() {
	useAppBootstrap()
	useGlobalShortcuts()
	return (
		<AppProviders>
			<AppShell />
			<ErrorBoundary message="Margin couldn’t display the dialog." className={dialogError}>
				<DialogsHost />
			</ErrorBoundary>
		</AppProviders>
	)
}
