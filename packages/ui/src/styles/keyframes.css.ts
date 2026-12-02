import { keyframes } from '@vanilla-extract/css'

/* The floating surfaces' entry and exit: dialogs, popovers and menus share them, and core imports
   them (`fadeIn` for an arriving passage, `spin` for the save indicator). */
export const popIn = keyframes({ from: { opacity: 0, transform: 'scale(0.96)' } })
export const popOut = keyframes({ to: { opacity: 0, transform: 'scale(0.97)' } })
export const fadeIn = keyframes({ from: { opacity: 0 } })
export const fadeOut = keyframes({ to: { opacity: 0 } })
export const spin = keyframes({ to: { transform: 'rotate(360deg)' } })

export const reduceMotion = '(prefers-reduced-motion: reduce)'
