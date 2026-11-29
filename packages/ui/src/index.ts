/**
 * Margin's design system: tokens and the shared components the app is built from
 * (docs/plans/design-system.md). Components land here in step 1b; the styles are CSS, imported
 * together as `@margin/ui/styles/index.css` (tokens, the touch scale and the control styles). The
 * entry also exports the dialog and popover motion helpers and the input-modality tracker.
 */
export { handOff, useDialogMotion, type DialogMotion } from './motion/dialogMotion'
export { trackInputModality } from './motion/inputModality'
export { toggleFluidPopoverMotion, usePopoverMotion } from './motion/popoverMotion'
