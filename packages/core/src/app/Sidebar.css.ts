import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { noHover, onTouch } from '../styles/scale'
import { uiClass } from '@margin/ui/classes'

export const sidebar = style({
	display: 'flex',
	flexDirection: 'column',
	gap: vars.space7,
	flex: `0 0 ${vars.sidebarW}`,
	padding: `${vars.space5} ${vars.space4}`,
	background: vars.chromeBg,
	borderRight: `1px solid ${vars.border}`,
	overflow: 'hidden auto',
	overscrollBehavior: 'contain',
	scrollbarWidth: 'none',
})
globalStyle(`${sidebar}::-webkit-scrollbar`, {
	display: 'none',
})
export const sidebarLibrary = style({
	marginTop: 'auto',
	color: vars.textMuted,
})
export const sectionHeading = style({
	display: 'flex',
	justifyContent: 'space-between',
	alignItems: 'center',
	minHeight: vars.controlH,
	marginBottom: vars.space2,
	paddingLeft: vars.space4,
	color: vars.textMuted,
})
globalStyle(`${sectionHeading} h2`, {
	margin: 0,
	fontSize: vars.textXs,
	fontWeight: 600,
	lineHeight: 1.3,
})
export const sidebarHint = style({
	color: vars.textMuted,
	fontSize: vars.textXs,
	lineHeight: 1.5,
	margin: 0,
	padding: `${vars.space2} ${vars.space4}`,
})
export const libraryStudyList = style({
	listStyle: 'none',
	margin: 0,
	padding: 0,
	display: 'grid',
	/* minmax(0, …): long titles ellipsize instead of widening the column. */
	gridTemplateColumns: 'minmax(0, 1fr)',
	gap: vars.space2,
})
export const libraryStudyRow = style({
	position: 'relative',
	display: 'flex',
	alignItems: 'center',
	borderRadius: vars.radiusSm,
})
globalStyle(`${libraryStudyRow} ${uiClass.button('row')}`, {
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
	display: 'block',
	lineHeight: vars.controlH,
})
globalStyle(`${libraryStudyRow} [hidden]`, {
	display: 'none',
})
export const studyTitleInput = style({
	width: '100%',
	fontSize: vars.textMd,
})
globalStyle(`${libraryStudyRow}:is(:hover, :focus-within) ${uiClass.button('row')}`, {
	paddingRight: `calc(2 * ${vars.controlHSm} + ${vars.space1} + ${vars.space3})`,
})
export const rowActions = style({
	position: 'absolute',
	right: vars.space2,
	display: 'flex',
	gap: vars.space1,
	opacity: 0,
	transition: `opacity ${vars.durationFast} ease`,
})
globalStyle(
	`${libraryStudyRow}:hover ${rowActions}, ${libraryStudyRow}:focus-within ${rowActions}`,
	{
		opacity: 1,
	},
)

globalStyle(onTouch(`${libraryStudyRow} ${rowActions}`), {
	'@media': { [noHover]: { opacity: 1 } },
})
globalStyle(onTouch(`${libraryStudyRow} ${uiClass.button('row')}`), {
	'@media': {
		[noHover]: {
			paddingRight: 'calc(2 * var(--control-h-sm) + var(--space-1) + var(--space-3))',
		},
	},
})
