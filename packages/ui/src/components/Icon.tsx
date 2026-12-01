import {
	BookA,
	BookOpen,
	Check,
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	ChevronUp,
	Circle,
	Command,
	Copy,
	Droplet,
	Ellipsis,
	Focus,
	Folder,
	Hand,
	Highlighter,
	LoaderCircle,
	Lock,
	Maximize,
	Minus,
	Moon,
	MousePointer2,
	MoveUpRight,
	PanelLeft,
	Pencil,
	PencilLine,
	Plus,
	Redo2,
	Scan,
	Search,
	Settings,
	Slash,
	Spline,
	Square,
	StickyNote,
	Sun,
	SunMoon,
	Tag,
	Tags,
	Trash2,
	TriangleAlert,
	Type,
	Undo2,
	X,
	ZoomIn,
	ZoomOut,
	type LucideProps,
} from 'lucide-react'

/*
 * Every glyph the app draws, by name. A static map, so the bundle keeps only these; a change of
 * icon library is this file alone (docs/plans/design-system.md, "Icons").
 */
const glyphs = {
	'book-a': BookA,
	'book-open': BookOpen,
	check: Check,
	'chevron-down': ChevronDown,
	'chevron-left': ChevronLeft,
	'chevron-right': ChevronRight,
	'chevron-up': ChevronUp,
	circle: Circle,
	command: Command,
	copy: Copy,
	droplet: Droplet,
	ellipsis: Ellipsis,
	focus: Focus,
	folder: Folder,
	hand: Hand,
	highlighter: Highlighter,
	'loader-circle': LoaderCircle,
	lock: Lock,
	maximize: Maximize,
	minus: Minus,
	moon: Moon,
	'mouse-pointer-2': MousePointer2,
	'move-up-right': MoveUpRight,
	'panel-left': PanelLeft,
	pencil: Pencil,
	'pencil-line': PencilLine,
	plus: Plus,
	'redo-2': Redo2,
	scan: Scan,
	search: Search,
	settings: Settings,
	slash: Slash,
	spline: Spline,
	square: Square,
	'sticky-note': StickyNote,
	sun: Sun,
	'sun-moon': SunMoon,
	tag: Tag,
	tags: Tags,
	'trash-2': Trash2,
	'triangle-alert': TriangleAlert,
	type: Type,
	'undo-2': Undo2,
	x: X,
	'zoom-in': ZoomIn,
	'zoom-out': ZoomOut,
}

export type IconName = keyof typeof glyphs
export const iconNames = Object.keys(glyphs) as IconName[]

/**
 * Glyph sizes: 12px for sidebar rows, 14px for menus and palette rows, 16px for the toolbar. One
 * rendered stroke (1.25px) at every size, so they read as the same weight, like SF Symbols.
 */
const sizes = { sm: 12, md: 14, lg: 16 } as const
export type IconSize = keyof typeof sizes

/** A glyph, hidden from assistive tech (its button carries the name). */
export function Icon({
	name,
	size,
	...props
}: { name: IconName; size: IconSize } & Omit<LucideProps, 'size' | 'ref'>) {
	const Glyph = glyphs[name]
	return <Glyph size={sizes[size]} strokeWidth={1.25} absoluteStrokeWidth {...props} />
}
