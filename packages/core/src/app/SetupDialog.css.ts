import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { settingsPanel } from './SettingsDialog.css'
import { uiClass } from '@margin/ui/classes'

export const setupPanel = style({
	width: `min(${vars.sheetW}, calc(100% - 40px))`,
	padding: vars.sheetInset,
	gap: vars.space6,
})
globalStyle(`${setupPanel}:focus, ${settingsPanel}:focus`, {
	outline: 'none',
})
export const setupGroup = style({
	display: 'grid',
	gridTemplateColumns: 'max-content minmax(0, 1fr)',
	columnGap: vars.space7,
	padding: `0 ${vars.space6}`,
	background: vars.surface,
	border: `${vars.strokeHairline} solid ${vars.hairline}`,
	borderRadius: vars.radiusMd,
})
export const setupRow = style({
	display: 'grid',
	gridTemplateColumns: 'subgrid',
	gridColumn: '1 / -1',
	alignItems: 'center',
	minHeight: vars.sheetRowH,
	padding: `${vars.space4} 0`,
})
globalStyle(`${setupRow} + ${setupRow}`, {
	borderTop: `${vars.strokeHairline} solid ${vars.hairline}`,
})
export const setupFolderControl = style({})
export const setupFolder = style({})
globalStyle(`${setupFolderControl}, ${setupFolder}`, {
	display: 'flex',
	alignItems: 'center',
	minWidth: 0,
})
globalStyle(`${setupFolderControl}`, {
	gap: vars.space5,
})
globalStyle(`${setupFolder}`, {
	flex: 1,
	gap: vars.space4,
})
globalStyle(`${setupFolder} > svg`, {
	flexShrink: 0,
})
export const setupFolderText = style({
	display: 'grid',
	gap: vars.space1,
	minWidth: 0,
})
export const setupFolderName = style({})
export const setupLocation = style({})
globalStyle(`${setupFolderName}, ${setupLocation}`, {
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
})
globalStyle(`${setupLocation}`, {
	color: vars.textMuted,
	fontSize: vars.textXs,
	direction: 'rtl',
	textAlign: 'left',
})
globalStyle(`${setupFolderControl} > ${uiClass.button('plain')}`, {
	flexShrink: 0,
})
globalStyle(`${setupRow} > select`, {
	width: '100%',
	textOverflow: 'ellipsis',
})
export const setupFootnote = style({
	padding: `0 ${vars.space6}`,
	fontSize: vars.textSm,
})
globalStyle(`${setupPanel} > ${uiClass.dialogActions}`, {
	marginTop: vars.space2,
})
