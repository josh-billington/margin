/*
 * Margin's design tokens as typed values, in three independent layers (docs/plans/design-system.md,
 * "Scale, not platform" and "Glass"): the colour theme (`dark`, with `light` overriding it), the
 * size scale (`regular`, with `touch` overriding it) and the glass opacity (`glass`), plus the
 * tokens no layer changes. theme.css.ts emits
 * them as the same CSS custom properties as before (`canvasBg` is `--canvas-bg`), so plain CSS keeps
 * reading `var(--canvas-bg)` and `.css.ts` files read `vars` from @margin/ui.
 */

/** The dark appearance, the default. */
export const dark = {
	night: '#141115',
	canvasBg: '#141115',
	canvasDot: '#1d1a1f',
	chromeBg: '#1c191d',
	surface: '#262228',
	/* Dialogs and toasts: the window chrome's colour, lifted off the dimmed canvas by border + shadow. */
	dialogBg: '#1f1b20',
	border: '#38333a',
	textMuted: '#8e8992',
	textScripture: '#f0f0f0',
	ink: '#fafafa',
	accent: '#00a2ff',
	/* Text on a solid --accent fill (primary button). */
	accentInk: '#141115',
	focusDim: 'rgba(20, 17, 21, 0.78)',
	focusDimOpacity: '0.22',
	sky: '#00a2ff',
	violet: '#a78bff',
	rose: '#ff5fb0',
	coral: '#ff6b5b',
	amber: '#f2a23a',
	green: '#30b377',
	skyTint: 'rgba(0, 162, 255, 0.16)',
	violetTint: 'rgba(167, 139, 255, 0.16)',
	roseTint: 'rgba(255, 95, 176, 0.16)',
	coralTint: 'rgba(255, 107, 91, 0.16)',
	amberTint: 'rgba(242, 162, 58, 0.16)',
	greenTint: 'rgba(48, 179, 119, 0.16)',

	/* Hairlines and hover fills that read on both solid chrome and glass. */
	hairline: 'rgba(255, 255, 255, 0.08)',
	hover: 'rgba(255, 255, 255, 0.06)',
	pressed: 'rgba(255, 255, 255, 0.1)',
	selected: 'rgba(255, 255, 255, 0.12)',
	segmentSelectedBg: 'var(--selected)',
	/* Menu and palette highlight: a deeper accent fill under white text, as native menus do.
	   (#fff on the bright --accent is only 2.7:1.) */
	accentFill: '#0b6bd6',
	onAccent: '#fff',
	/* The native text-selection wash. */
	textSelection: 'rgba(0, 162, 255, 0.35)',
	/* Ink washes for tag emphasis on scripture words. */
	inkWash: 'rgba(250, 250, 250, 0.12)',
	inkWashStrong: 'rgba(250, 250, 250, 0.26)',
	inkWashFlash: 'rgba(250, 250, 250, 0.5)',
	/* Pen: handwritten notes and arrows. Same as --ink in dark. */
	pen: '#fafafa',
	/* Muted text on glass (chrome and the floating surfaces): lighter than --text-muted, so it keeps
	   4.5:1 over whatever shows through. */
	textMutedOnGlass: '#a8a3ad',

	/* Glass surfaces (styles/glass.css.ts). Each fill is its solid colour at an alpha from its floor
	   (at --glass-opacity 0) to 1, over the backdrop blurred, saturated and dimmed by
	   --glass-brightness. A floor is the lowest alpha at which every text on that surface keeps
	   4.5:1 over a white or black backdrop (glass.test.ts). Dark glass dims what shows through, as
	   the system's dark materials do. */
	glassBrightness: '0.7',
	glassFloorPopover: '0.9',
	glassFloorMenu: '0.85',
	glassFloorToast: '0.82',
	glassFloorToolbar: '0.52',
	glassFloorDialog: '0.95',
	/* The toolbar capsule's rim: light catching the edge from above, as on the system's glass. */
	glassRim:
		'inset 0 0 0 0.5px rgba(255, 255, 255, 0.16), inset 0 1px 0.5px rgba(255, 255, 255, 0.22), inset 0 -0.5px 0.5px rgba(255, 255, 255, 0.1)',
	/* The Finder folder: one artwork in both appearances, like macOS. */
	folderBack: '#3ba4ea',
	folderFront: '#6cc2f6',

	/* Elevation for solid floating panels. */
	shadowToolbar: '0 6px 20px rgba(0, 0, 0, 0.27)',
	shadowPopover: '0 8px 24px rgba(0, 0, 0, 0.32)',
	shadowDialog: '0 16px 48px rgba(0, 0, 0, 0.4)',
	shadowSegment: '0 1px 2px rgba(0, 0, 0, 0.16)',
	edgeHighlight: 'inset 0 1px 0 rgba(255, 255, 255, 0.06)',
	/* Slider knob: light on dark, like the native dark knob. */
	knob: '#e8e8ea',
}

type Theme = Record<keyof typeof dark, string>

/* Light ("paper") appearance, applied by <html data-appearance="light">. Tag names are stored in
   studies, so only the shades change here, never the names. Tokens it leaves out keep the dark
   value. */
export const light = {
	canvasBg: '#f7f4f0',
	canvasDot: '#e6e1da',
	chromeBg: '#f0ece7',
	surface: '#fffdfa',
	dialogBg: '#fffdfa',
	border: '#dcd6ce',
	textMuted: '#6a656f',
	textScripture: '#2b272e',
	ink: '#1c191d',
	accent: '#0067c8',
	accentInk: '#fff',
	accentFill: '#0067c8',
	focusDim: 'rgba(247, 244, 240, 0.78)',
	focusDimOpacity: '0.28',
	sky: '#0067c8',
	violet: '#6c4fd6',
	rose: '#c2185f',
	coral: '#c73320',
	amber: '#a05600',
	green: '#167347',
	skyTint: 'rgba(0, 103, 200, 0.16)',
	violetTint: 'rgba(108, 79, 214, 0.16)',
	roseTint: 'rgba(194, 24, 95, 0.16)',
	coralTint: 'rgba(199, 51, 32, 0.16)',
	amberTint: 'rgba(160, 86, 0, 0.16)',
	greenTint: 'rgba(22, 115, 71, 0.16)',

	hairline: 'rgba(28, 25, 29, 0.1)',
	hover: 'rgba(28, 25, 29, 0.06)',
	pressed: 'rgba(28, 25, 29, 0.1)',
	selected: 'rgba(28, 25, 29, 0.1)',
	segmentSelectedBg: 'var(--surface)',
	textSelection: 'rgba(0, 103, 200, 0.2)',
	inkWash: 'rgba(28, 25, 29, 0.09)',
	inkWashStrong: 'rgba(28, 25, 29, 0.2)',
	inkWashFlash: 'rgba(28, 25, 29, 0.4)',
	/* Warm graphite rather than near-black, so pen marks sit under the scripture instead of over it. */
	pen: '#3a3540',
	textMutedOnGlass: '#5a555f',
	glassBrightness: '1.05',
	glassFloorPopover: '0.94',
	glassFloorMenu: '0.82',
	glassFloorToast: '0.82',
	glassFloorToolbar: '0.58',
	glassFloorDialog: '0.96',
	glassRim:
		'inset 0 0 0 0.5px rgba(40, 30, 20, 0.12), inset 0 1px 0.5px rgba(255, 255, 255, 0.9), inset 0 -0.5px 0.5px rgba(255, 255, 255, 0.6)',

	/* Paper needs layered shadows: a tight contact edge plus a wide, faint ambient. (The line breaks
	   are part of the custom property's value, so they stay as the CSS had them.) */
	shadowToolbar:
		'0 1px 2px rgba(40, 30, 20, 0.06), 0 4px 12px rgba(40, 30, 20, 0.06),\n\t\t0 10px 28px rgba(40, 30, 20, 0.08)',
	shadowPopover:
		'0 1px 2px rgba(40, 30, 20, 0.07), 0 4px 10px rgba(40, 30, 20, 0.06),\n\t\t0 14px 36px rgba(40, 30, 20, 0.12)',
	shadowDialog:
		'0 1px 3px rgba(40, 30, 20, 0.08), 0 8px 20px rgba(40, 30, 20, 0.08),\n\t\t0 24px 48px rgba(40, 30, 20, 0.1)',
	shadowSegment: '0 1px 2px rgba(40, 30, 20, 0.1)',
	knob: '#fff',
} satisfies Partial<Theme>

/** The regular scale (compact macOS density), the default. Canvas shapes always use it. */
export const regular = {
	/* Type. */
	text2xs: '10px',
	textXs: '11px',
	textSm: '12px',
	textMd: '13px',
	textLg: '15px',

	/* Space, size and radius scale. */
	strokeHairline: '1px',
	space1: '2px',
	space2: '4px',
	space3: '6px',
	space4: '8px',
	space5: '12px',
	space6: '16px',
	space7: '24px',
	controlHSm: '22px',
	controlH: '26px',
	controlHLg: '30px',
	/* A fingertip's minimum hit area (Apple HIG), on any scale: hit-area rules for coarse pointers use it. */
	touchTarget: '44px',
	/* Palette rows, toolbar buttons and the reference field. */
	rowH: '28px',
	radiusXs: '4px',
	radiusSm: '6px',
	radiusMd: '10px',
	radiusLg: '14px',
	radiusXl: '18px',
	/* Anchored floating surfaces (popovers, menus, toasts) share one radius; controls use --radius-sm. */
	radiusFloat: 'var(--radius-md)',
	/* Sheets (first-run setup): System Settings proportions, roomier than the compact dialogs. */
	sheetW: '520px',
	insertDialogW: '420px',
	sheetInset: '20px',
	sheetRowH: '56px',
	titlebarH: '52px',
	sidebarW: '220px',
	toolbarBottom: '20px',
}

type Scale = Record<keyof typeof regular, string>

/* The touch scale, applied by <html data-scale="touch"> (main.tsx sets it for a host without the
   Mac's menu bar or with a finger for a pointer). Dynamic Type: the iPad's text-size setting arrives
   as the system body size (17px by default, scale.css). The UI type scale is expressed against it,
   so the default reads exactly as the regular scale and a larger setting grows the chrome with it,
   up to half again so the sidebar still holds a title. A fingertip needs 44pt (Apple HIG): rows and
   fields grow to it, and with the text after that; icons keep their size, only the box around them
   grows. */
export const touch = {
	text2xs: 'min(calc(10rem / 17), 15px)',
	textXs: 'min(calc(11rem / 17), 16.5px)',
	textSm: 'min(calc(12rem / 17), 18px)',
	textMd: 'min(calc(13rem / 17), 19.5px)',
	textLg: 'min(calc(15rem / 17), 22.5px)',
	controlHSm: 'clamp(var(--touch-target), calc(44rem / 17), 66px)',
	controlH: 'var(--control-h-sm)',
	rowH: 'var(--control-h-sm)',
} satisfies Partial<Scale>

/* The glass layer: how solid the glass surfaces are, 0 (each at its floor) to 1 (solid). One value
   drives every surface and the window chrome; core sets it on <html> from the launch value or a
   `?glass=` flag, and `data-glass='none'` (glass off, Reduce Transparency) replaces glass with the
   solid look. The default matches GLASS_OPACITY_DEFAULT in @margin/contract. */
export const glass = {
	glassOpacity: '0.15',
}

/** Tokens no layer changes. */
export const constant = {
	/* Type: Apple system font everywhere; Gochi Hand only for handwritten notes. */
	fontUi: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
	fontHand: "'Gochi Hand', 'Bradley Hand', cursive",
	/* One dimming for every unavailable control, menu item and palette row. */
	disabledOpacity: '0.45',

	/* Motion. */
	durationFast: '120ms',
	durationBase: '150ms',
	durationSlow: '180ms',
	easeOut: 'cubic-bezier(0.23, 1, 0.32, 1)',

	/* Glass: the frost behind every glass surface, heavier on panels than on the toolbar, whose lens
	   shows the canvas bending at its rim. */
	glassBlur: '24px',
	glassBlurToolbar: '6px',
	glassSaturate: '1.8',
	/* The window chrome: with Liquid Glass ('native') this scrim runs from the floor to 1 with
	   --glass-opacity (GLASS_CHROME_FLOOR in @margin/contract), in the canvas colour, over the native
	   tint on the same scale (never below the clear end's alpha; main's glass.ts), so chrome text
	   stays at 4.5:1 on any wallpaper through the two layers together. Vibrancy has no tint, so it
	   raises the floor (`vibrancy` below). */
	glassFloorChrome: '0.6',
	glassScrim:
		'color-mix(in srgb, var(--canvas-bg) calc((var(--glass-floor-chrome) + (1 - var(--glass-floor-chrome)) * var(--glass-opacity)) * 100%), transparent)',
}

/* Vibrancy (macOS before 26) has no native tint layer, so the scrim is the only thing behind the
   title bar and sidebar: its floor alone keeps chrome text at 4.5:1 on any wallpaper. theme.css.ts
   applies this under `:root[data-glass='vibrancy']`. */
export const vibrancy = {
	glassFloorChrome: '0.85',
} satisfies Partial<typeof constant>

/** Every token's default value: what `:root` declares. */
export const tokens = { ...dark, ...regular, ...glass, ...constant }

export type Token = keyof typeof tokens

/** A token's custom property name: `canvasBg` is `--canvas-bg`, `text2xs` is `--text-2xs`. */
export const cssName = (token: string) =>
	`--${token.replace(/[A-Z]|\d+/g, (part) => `-${part.toLowerCase()}`)}`
