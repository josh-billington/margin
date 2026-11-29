/*
 * Core's own styles (each component's `.css.ts`), in cascade order: the order their rules had as
 * plain CSS, the app shell's first, then the canvas's, the sidebar's lists, the diagram tools and the
 * Add verses dialog. main.tsx imports this right after styles/index.css, so these rules follow the
 * reset, tldraw's stylesheet and @margin/ui's, as they did, even for a component first used in a lazy
 * chunk. A module another one imports (for its class name) comes before it: imports between .css.ts
 * files can pull a module earlier than its place in this list, so rules must not rely on order across
 * files for equal-specificity ties.
 */
import '../app/AppShell.css'
import '../app/SaveIndicator.css'
import '../app/EmptyHint.css'
import '../app/SetupDialog.css'
import '../app/ErrorBoundary.css'
import '../canvas/MarginCanvas.css'
import '../canvas/shapes/passage/PassageComponent.css'
import '../canvas/popoverContent.css'
import '../canvas/shapes/note/NoteComponent.css'
import '../canvas/shapes/note/NoteOptions.css'
import '../canvas/highlights/TagPopover.css'
import '../app/NewTagForm.css'
import '../canvas/shapes/passage/TranslationControl.css'
import '../canvas/lookup/LookupPopover.css'
import '../app/LibraryLockNotice.css'
import '../app/PassageList.css'
import '../app/TagsSection.css'
import '../app/DiagramTools.css'
import '../insertion/InsertPassageDialog.css'
import './motion.css'
