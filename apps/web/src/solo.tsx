import { boot } from '@renderer/boot'
import { App } from '@renderer/App'
import { ShareButton } from './live/ShareButton'
import { PrototypeNotice } from './PrototypeNotice'

boot(
	<>
		<App />
		<ShareButton />
		<PrototypeNotice />
	</>,
)
