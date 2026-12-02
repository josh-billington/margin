/**
 * Margin's design system: tokens and the shared components the app is built from
 * (docs/plans/design-system.md). Components are controlled through props and read no app state.
 * The tokens are a vanilla-extract theme, `@margin/ui/styles/theme.css.ts`, whose contract `vars`
 * this entry exports for `.css.ts` files, with the default values as `tokens`. The components style
 * themselves in their own `.css.ts` files, which `@margin/ui/styles/components.ts` gathers in
 * cascade order with the Sonner and cmdk overrides; an app imports both first. The rest is plain
 * CSS, imported together as `@margin/ui/styles/index.css` (the touch scale and element defaults).
 * The entry also exports the touch scale's overrides (`touch`), the toolbar glass class (the
 * canvas toolbar is core's) and the media query glass needs, the class-name joiner `cx`, the dialog and popover motion
 * helpers and the input-modality tracker. Toasts are a separate entry,
 * `@margin/ui/toast`.
 */
export { vars } from './styles/theme.css'
export { tokens, touch, type Token } from './styles/tokens'
export { glassMediaQuery, glassMediaUnknown, glassToolbar } from './styles/glass.css'
export { cx } from './components/cx'
export { handOff, useDialogMotion, type DialogMotion } from './motion/dialogMotion'
export { trackInputModality } from './motion/inputModality'
export { toggleFluidPopoverMotion, usePopoverMotion } from './motion/popoverMotion'
export { ColorChoices, type ColorChoicesProps } from './components/ColorChoices'
export { Icon, iconNames, type IconName, type IconSize } from './components/Icon'
export { IconButton, type IconButtonProps } from './components/IconButton'
export { Slider, type SliderProps } from './components/Slider'
export { TooltipProvider } from './components/TooltipProvider'
export { Button, type ButtonProps, type ButtonVariant } from './components/Button'
export { CheckRow, type CheckRowProps } from './components/CheckRow'
export { Kbd } from './components/Kbd'
export { Segmented, type SegmentedOption, type SegmentedProps } from './components/Segmented'
export { Select, type SelectProps } from './components/Select'
export { Spinner, type SpinnerProps } from './components/Spinner'
export { Swatch } from './components/Swatch'
export { TextField, type TextFieldProps } from './components/TextField'
export { VisuallyHidden } from './components/VisuallyHidden'
export { Command } from './components/Command'
export { ConfirmDialog, type ConfirmDialogProps } from './components/ConfirmDialog'
export {
	Dialog,
	DialogActions,
	DialogClose,
	DialogDescription,
	type DialogProps,
} from './components/Dialog'
export {
	Menu,
	MenuContent,
	MenuItem,
	MenuSeparator,
	MenuSub,
	MenuSubContent,
	MenuSubTrigger,
	MenuTrigger,
	type MenuContentProps,
	type MenuSubContentProps,
} from './components/Menu'
export {
	Popover,
	PopoverAnchor,
	PopoverClose,
	PopoverContent,
	PopoverTrigger,
	type PopoverContentProps,
} from './components/Popover'
export { Tooltip, type TooltipProps } from './components/Tooltip'
