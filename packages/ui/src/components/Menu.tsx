import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import type { Ref } from 'react'

export const Menu = DropdownMenu.Root
export const MenuTrigger = DropdownMenu.Trigger
export const MenuSub = DropdownMenu.Sub

const surface = (className: string | undefined, scroll: boolean | undefined) =>
	['margin-menu', scroll && 'margin-menu-scroll', className].filter(Boolean).join(' ')

export interface MenuContentProps extends DropdownMenu.DropdownMenuContentProps {
	ref?: Ref<HTMLDivElement>
	/** A long list (translations) scrolls within half the window. */
	scroll?: boolean
}

/** The dropdown surface, in a portal. Placement is Radix's. */
export function MenuContent({ scroll, className, ...props }: MenuContentProps) {
	return (
		<DropdownMenu.Portal>
			<DropdownMenu.Content className={surface(className, scroll)} {...props} />
		</DropdownMenu.Portal>
	)
}

export interface MenuSubContentProps extends DropdownMenu.DropdownMenuSubContentProps {
	ref?: Ref<HTMLDivElement>
	scroll?: boolean
}

export function MenuSubContent({ scroll, className, ...props }: MenuSubContentProps) {
	return (
		<DropdownMenu.Portal>
			<DropdownMenu.SubContent className={surface(className, scroll)} {...props} />
		</DropdownMenu.Portal>
	)
}

/** A menu row; a trailing Kbd shows its shortcut. */
export function MenuItem({ className, ...props }: DropdownMenu.DropdownMenuItemProps) {
	return (
		<DropdownMenu.Item
			className={className ? `margin-menu-item ${className}` : 'margin-menu-item'}
			{...props}
		/>
	)
}

/** A row that opens a submenu. */
export function MenuSubTrigger({ className, ...props }: DropdownMenu.DropdownMenuSubTriggerProps) {
	return (
		<DropdownMenu.SubTrigger
			className={className ? `margin-menu-item ${className}` : 'margin-menu-item'}
			{...props}
		/>
	)
}

export function MenuSeparator({ className, ...props }: DropdownMenu.DropdownMenuSeparatorProps) {
	return (
		<DropdownMenu.Separator
			className={className ? `margin-menu-separator ${className}` : 'margin-menu-separator'}
			{...props}
		/>
	)
}
