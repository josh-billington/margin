/**
 * Touch hosts (iPad, or a Mac driven by touch) set `data-scale='touch'` on the root. Touch rules
 * are scoped to it so a Mac never matches them.
 */
export const onTouch = (selector: string) => `:root[data-scale='touch'] ${selector}`
export const coarse = '(pointer: coarse)'
export const noHover = '(hover: none)'
