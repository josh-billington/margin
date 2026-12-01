import { globalKeyframes } from '@vanilla-extract/css'

/*
 * The floating surfaces' entry and exit, under global names: dialogs, popovers and menus share
 * them, and core's CSS runs them too (`fade-in` in canvas.css, `pop-in` in touch.css). Reduce
 * Motion redefines `pop-in` and `pop-out` without the scale in base.css, because vanilla-extract
 * can't put keyframes inside a media query and plain CSS that comes later can.
 */
export const popIn = 'pop-in'
export const popOut = 'pop-out'
export const fadeIn = 'fade-in'
export const fadeOut = 'fade-out'

globalKeyframes(popIn, { from: { opacity: 0, transform: 'scale(0.96)' } })
globalKeyframes(popOut, { to: { opacity: 0, transform: 'scale(0.97)' } })
globalKeyframes(fadeIn, { from: { opacity: 0 } })
globalKeyframes(fadeOut, { to: { opacity: 0 } })
