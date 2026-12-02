import { installHost } from './host'

declare const __IPAD_PROBE__: boolean

await installHost()
await import('@margin/core/main')
if (__IPAD_PROBE__) await import('./probe')
