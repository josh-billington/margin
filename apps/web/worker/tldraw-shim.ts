/**
 * Stands in for `tldraw` when the Worker bundles core's shape validators
 * (packages/core/src/canvas/shapes/types.ts). That file needs only these two names, which live in
 * tldraw's schema packages; the full `tldraw` package (React, DOM) does not belong in a Worker.
 * wrangler.jsonc aliases `tldraw` to this file for the Worker build only.
 */
export { T } from '@tldraw/validate'
export { createShapePropsMigrationSequence } from '@tldraw/tlschema'
