import { globalStyle, style } from '@vanilla-extract/css'
import { vars } from '@margin/ui'
import { coarse, onTouch } from '../../styles/scale'
import { uiClass } from '@margin/ui/classes'

export const lookupPopover = style({})
globalStyle(`${uiClass.popover}${lookupPopover}`, {
	width: 'min(340px, calc(100vw - 32px))',
	maxWidth: 'none',
	minWidth: 0,
	overflow: 'hidden',
	maxHeight: 'min(60vh, var(--radix-popover-content-available-height, 60vh))',
	padding: 0,
	gap: 0,
	display: 'flex',
	flexDirection: 'column',
	fontSize: vars.textMd,
	lineHeight: 1.45,
})
export const lookupHeader = style({
	padding: `${vars.space5} ${vars.space6} ${vars.space4}`,
	flexShrink: 0,
})
globalStyle(`${lookupHeader} > strong`, {
	display: 'block',
	paddingBlock: vars.space1,
})
export const lookupBack = style({
	display: 'inline-flex',
	alignItems: 'center',
	gap: vars.space1,
	height: vars.controlHSm,
	margin: `0 0 ${vars.space2} calc(-1 * ${vars.space3})`,
	padding: `0 ${vars.space3} 0 ${vars.space1}`,
	color: vars.textMuted,
	fontSize: vars.textSm,
})
globalStyle(`${lookupBack} > [lang]`, {
	fontSize: vars.textLg,
	unicodeBidi: 'isolate',
})
globalStyle(`${lookupBack}:hover`, {
	'@media': {
		'(hover: hover) and (pointer: fine)': {
			color: vars.ink,
		},
	},
})
export const lookupHeadword = style({
	display: 'flex',
	alignItems: 'baseline',
	justifyContent: 'space-between',
	gap: vars.space5,
})
/* The system font everywhere: SF Hebrew and SF Greek ship with macOS and carry pointing and
   polytonic marks. */
globalStyle(`${lookupPopover} [lang='he'], ${lookupPopover} [lang='grc']`, {
	fontFamily: vars.fontUi,
})
globalStyle(`${lookupHeadword} > [lang]`, {
	fontSize: '28px',
	lineHeight: 1.3,
})
export const lookupId = style({
	fontSize: vars.textXs,
	fontVariantNumeric: 'tabular-nums',
	color: vars.textMuted,
})
export const lookupSubtitle = style({
	overflow: 'hidden',
	whiteSpace: 'nowrap',
	textOverflow: 'ellipsis',
	fontSize: vars.textSm,
})
export const lookupTransliteration = style({
	fontStyle: 'italic',
})
export const lookupEnglish = style({
	color: vars.ink,
})
export const lookupSupplied = style({
	fontStyle: 'italic',
})
export const lookupBody = style({
	padding: `${vars.space5} ${vars.space6}`,
	borderTop: `1px solid ${vars.hairline}`,
	overflowY: 'auto',
	minHeight: 0,
	overscrollBehavior: 'contain',
})
globalStyle(`${lookupBody} p`, {
	margin: `0 0 ${vars.space5}`,
	overflowWrap: 'anywhere',
})
globalStyle(`${lookupBody} > p:last-child`, {
	marginBottom: 0,
})
export const lookupDefinition = style({})
globalStyle(`${lookupBody} ${lookupDefinition}`, {
	marginBottom: vars.space5,
})
export const lookupFacts = style({
	display: 'grid',
	gridTemplateColumns: '56px 1fr',
	gap: `${vars.space3} ${vars.space4}`,
	margin: 0,
	fontSize: vars.textSm,
})
globalStyle(`${lookupFacts} dt`, {
	color: vars.textMuted,
})
globalStyle(`${lookupFacts} dd`, {
	margin: 0,
	minWidth: 0,
	overflowWrap: 'anywhere',
})
export const lookupCollapsed = style({
	display: '-webkit-box',
	WebkitBoxOrient: 'vertical',
	WebkitLineClamp: '2',
	overflow: 'hidden',
})
globalStyle(`${lookupFacts} ${uiClass.button('text')}`, {
	display: 'block',
	height: 'auto',
	marginTop: vars.space2,
	padding: 0,
	fontSize: vars.textSm,
})
export const lookupRef = style({})
globalStyle(`${uiClass.popover} ${lookupRef}`, {
	display: 'inline',
	height: 'auto',
	padding: 0,
	borderRadius: vars.radiusXs,
	color: vars.accent,
	font: 'inherit',
	fontVariantNumeric: 'tabular-nums',
})
globalStyle(`${lookupRef} > [lang]`, {
	marginLeft: '0.3em',
	unicodeBidi: 'isolate',
	fontSize: '1.15em',
	lineHeight: 1,
})
export const lookupMuted = style({
	color: vars.textMuted,
})
export const lookupActions = style({
	display: 'flex',
	alignItems: 'center',
	gap: vars.space2,
	padding: `${vars.space3} ${vars.space4} ${vars.space3} ${vars.space6}`,
	borderTop: `1px solid ${vars.hairline}`,
	flexShrink: 0,
})
export const lookupSource = style({
	flex: 1,
	minWidth: 0,
	overflow: 'hidden',
	whiteSpace: 'nowrap',
	textOverflow: 'ellipsis',
	color: vars.textMuted,
	fontSize: vars.textXs,
})
globalStyle(`${uiClass.popover} ${lookupActions} ${uiClass.button('icon')}`, {
	padding: 0,
	color: vars.textMuted,
})
globalStyle(`${uiClass.popover} ${lookupActions} ${uiClass.button('icon')}:hover`, {
	'@media': {
		'(hover: hover) and (pointer: fine)': {
			color: vars.ink,
		},
	},
})
export const lookupChoices = style({
	display: 'grid',
	gap: vars.space1,
	margin: `0 calc(-1 * ${vars.space3})`,
})
globalStyle(`${lookupChoices} button`, {
	display: 'flex',
	alignItems: 'baseline',
	justifyContent: 'space-between',
	gap: vars.space5,
	paddingInline: vars.space3,
	textAlign: 'left',
})
export const lookupManual = style({
	marginTop: vars.space5,
	gap: vars.space4,
})
globalStyle(`${lookupManual} label`, {
	gap: vars.space2,
	color: vars.textMuted,
	fontSize: vars.textSm,
})
globalStyle(`${lookupManual} input, ${lookupManual} select`, {
	width: '100%',
})
globalStyle(`${lookupManual} ${uiClass.button('popover-action')}`, {
	marginTop: 0,
})
export const lookupTarget = style({
	background: vars.inkWashStrong,
	borderRadius: vars.radiusXs,
})
export const lookupDictionaries = style({
	flexShrink: 0,
	margin: `0 ${vars.space6} ${vars.space4}`,
})
export const lookupLoading = style({
	display: 'flex',
	justifyContent: 'center',
	padding: `${vars.space5} 0`,
})
globalStyle(`${lookupHeadword} > ${uiClass.spinner}`, {
	alignSelf: 'center',
})
export const lookupSenses = style({
	display: 'grid',
	gap: vars.space4,
	listStyle: 'none',
	padding: 0,
	margin: 0,
	fontSize: vars.textMd,
})
globalStyle(`${lookupSenses} li`, {
	display: 'grid',
	gridTemplateColumns: `minmax(${vars.space6}, max-content) minmax(0, 1fr)`,
	gap: vars.space3,
	overflowWrap: 'anywhere',
})
globalStyle(`${lookupSenses} ${lookupSenses}`, {
	marginTop: vars.space2,
	gap: vars.space2,
})
export const lookupSenseStem = style({})
globalStyle(`${lookupSenses} li${lookupSenseStem}`, {
	gridTemplateColumns: 'minmax(0, 1fr)',
})
export const lookupSenseNumber = style({})
export const lookupBdbText = style({})
export const lookupBdbRef = style({})
globalStyle(`${lookupSenseNumber}, ${lookupBdbText}, ${lookupBdbRef}`, {
	color: vars.textMuted,
})
globalStyle(`${lookupSenseNumber}`, {
	fontVariantNumeric: 'tabular-nums',
})
export const lookupSenseLabel = style({
	fontSize: vars.textSm,
	fontWeight: 600,
	color: vars.ink,
	marginBottom: vars.space2,
})
export const lookupBdbDef = style({})
export const lookupBdbHebrew = style({})
globalStyle(`${lookupBdbDef}, ${lookupBdbHebrew}`, {
	color: vars.ink,
	fontWeight: 400,
})
export const lookupBdbMeta = style({})
globalStyle(`${lookupBdbRef}, ${lookupBdbMeta}`, {
	fontSize: vars.textSm,
})
globalStyle(`${lookupBdbMeta}`, {
	marginInlineStart: vars.space3,
	color: vars.textMuted,
	fontWeight: 400,
})
export const lookupBdbSection = style({})
globalStyle(`${lookupBdbSection} + ${lookupBdbSection}`, {
	marginTop: vars.space6,
	paddingTop: vars.space5,
	borderTop: `${vars.strokeHairline} solid ${vars.hairline}`,
})
export const lookupBdbHeading = style({
	margin: `0 0 ${vars.space4}`,
	fontSize: vars.textMd,
	fontWeight: 600,
})
export const lookupSenseInline = style({})
globalStyle(`${lookupSenseInline} > ${lookupSenseNumber}`, {
	fontSize: vars.textSm,
})
globalStyle(`${lookupSenses} li > div > ${lookupSenses}:first-child`, {
	marginTop: 0,
})

globalStyle(onTouch(lookupFacts), { gridTemplateColumns: 'minmax(56px, max-content) 1fr' })
globalStyle(onTouch(`${uiClass.popover} ${lookupRef}`), {
	'@media': { [coarse]: { position: 'relative' } },
})
globalStyle(onTouch(`${uiClass.popover} ${lookupRef}::before`), {
	'@media': {
		[coarse]: {
			content: "''",
			position: 'absolute',
			inset: 'min(0px, calc(50% - var(--touch-target) / 2))',
		},
	},
})
