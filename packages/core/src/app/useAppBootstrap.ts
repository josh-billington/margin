import { useEffect } from 'react'
import {
	initializeStudies,
	handleLibraryEvent,
	flushBeforeClose,
	useStudySession,
} from '../study/session'
import { loadPreferences, updatePreferences } from '../lib/preferences'
import { runCommand } from './commands'
import { useUiStore } from './uiStore'

export function useAppBootstrap() {
	useEffect(() => {
		void initializeStudies()
		void loadPreferences()
		const offLibrary = window.margin.events.onLibrary(handleLibraryEvent)
		const offFlush = window.margin.events.onFlush(flushBeforeClose)
		const offCommand = window.margin.events.onCommand(runCommand)
		const offLastStudy = useStudySession.subscribe((state, previous) => {
			if (state.currentId && state.currentId !== previous.currentId)
				void updatePreferences({ lastOpenedStudyId: state.currentId })
		})
		const offSidebar = useUiStore.subscribe((state, previous) => {
			if (state.sidebarOpen !== previous.sidebarOpen)
				window.margin.menu.setSidebarShown(state.sidebarOpen)
		})
		return () => {
			offSidebar()
			offLibrary()
			offFlush()
			offCommand()
			offLastStudy()
		}
	}, [])
}
