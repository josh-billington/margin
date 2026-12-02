import { button, type ButtonVariant } from './components/Button.css'
import { checkRow } from './components/CheckRow.css'
import { colorChoices } from './components/ColorChoices.css'
import { commandDialog, dialogActions, dialogOverlay, dialogPanel } from './components/Dialog.css'
import { menu, menuItem } from './components/Menu.css'
import { popover } from './components/Popover.css'
import { segmented } from './components/Segmented.css'
import { spinner } from './components/Spinner.css'
import { field } from './components/TextField.css'
import { tooltip } from './components/Tooltip.css'

/**
 * The classes of ui's components, for app styles that place or adjust them in context
 * (`${uiClass.popover} ${lookupRef}`). Select these, not class names written as strings.
 */
export const uiClass = {
	button: (variant: ButtonVariant) => button.classNames.variants.variant[variant],
	checkRow,
	colorChoices,
	commandDialog,
	dialogActions,
	dialogOverlay,
	dialogPanel,
	field,
	menu,
	menuItem,
	popover,
	segmented,
	spinner,
	tooltip,
}
