/*
 * The component styles (each component's `.css.ts`) and the third-party overrides, in cascade
 * order: the order their rules had as plain CSS, where rules of equal specificity in two files
 * meet. main.tsx and Storybook's preview import this right after the theme, so it leads the
 * stylesheet: before tldraw's stylesheet, core's CSS and the plain CSS still here (index.css), even
 * for a component first used in a lazy chunk. Core's rules on these components' class names
 * therefore still come after them. (A rule that won a tie with base.css by following it says so
 * in its own file now.)
 */
import '../components/VisuallyHidden.css'
import '../components/Kbd.css'
import '../components/Button.css'
import '../components/Segmented.css'
import '../components/TextField.css'
import '../components/CheckRow.css'
import '../components/ColorChoices.css'
import '../components/Slider.css'
import '../components/Swatch.css'
import '../components/Spinner.css'
import '../components/Tooltip.css'
import './keyframes.css'
import '../components/Dialog.css'
import '../components/Popover.css'
import '../components/Menu.css'
import '../components/Command.css'
import './overrides.css'
import './glass.css'
