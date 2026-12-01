import type { ReactNode } from 'react'
import { TooltipProvider } from '@margin/ui'
import { Toaster } from '@margin/ui/toast'
import { useAppearance } from './glass'

export function AppProviders({ children }: { children: ReactNode }) {
	const appearance = useAppearance()
	return (
		<TooltipProvider>
			{children}
			<Toaster theme={appearance} />
		</TooltipProvider>
	)
}
