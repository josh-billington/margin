import { createTLSchema, defaultBindingSchemas, defaultShapeSchemas } from '@tldraw/tlschema'
import {
	inkBindingPropsSchema,
	inkShapePropsSchema,
} from '../../../packages/contract/src/study/types'
import {
	noteMigrations,
	noteValidators,
	passageMigrations,
	passageValidators,
	validator,
} from '../../../packages/core/src/canvas/shapes/types'

/**
 * The room's schema: tldraw's defaults plus Margin's shapes and binding, with the same validators
 * and migrations the app registers. Passage and note come from core's own file (with `tldraw`
 * aliased to the schema packages); ink's are written out here because InkShapeUtil.tsx, where the
 * app declares them, imports the full tldraw. Keep these three in step with InkShapeUtil.
 */
export const schema = createTLSchema({
	shapes: {
		...defaultShapeSchemas,
		passage: { props: passageValidators, migrations: passageMigrations },
		'margin-note': { props: noteValidators, migrations: noteMigrations },
		'margin-ink': {
			props: {
				kind: validator(inkShapePropsSchema.shape.kind.parse),
				points: validator(inkShapePropsSchema.shape.points.parse),
				size: validator(inkShapePropsSchema.shape.size.parse),
			},
		},
	},
	bindings: {
		...defaultBindingSchemas,
		'margin-ink': {
			props: {
				terminal: validator(inkBindingPropsSchema.shape.terminal.parse),
				anchor: validator(inkBindingPropsSchema.shape.anchor.parse),
			},
		},
	},
})
