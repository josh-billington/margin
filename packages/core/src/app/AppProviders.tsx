import type { ReactNode } from 'react'
import { TooltipProvider } from '@margin/ui'
import { Toaster } from 'sonner'
import { useAppearance } from './glass'

export function AppProviders({ children }: { children: ReactNode }) {
	const appearance = useAppearance()
	return (
		<TooltipProvider>
			{children}
			<Toaster
				theme={appearance}
				position="bottom-right"
				offset={{ bottom: 72, right: 16 }}
				toastOptions={{
					classNames: { actionButton: 'button button-primary', cancelButton: 'button' },
				}}
			/>
		</TooltipProvider>
	)
}
