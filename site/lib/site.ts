export const site = {
	name: 'Margin',
	url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://margin-bible.pages.dev',
	description:
		'Make it your own. Map out your study, find connections between verses, notes, and ideas.',
	/** Direct .dmg download. Pre-releases are skipped by GitHub's releases/latest, so this names the
	 * tag: update it with each release. */
	downloadUrl:
		'https://github.com/josh-billington/margin/releases/download/v0.9.0-beta.2/margin-arm64.dmg' as
			| string
			| null,
	githubUrl: 'https://github.com/josh-billington/margin' as string | null,
	issuesUrl: 'https://github.com/josh-billington/margin/issues',
	/** PostHog web analytics (US cloud). A project key is public by design: it only sends events. */
	posthog: {
		key: 'phc_mrPjtjYk5ETTZUxTbWLRBdkofNVxUpiF2QygTf5HHqUx',
		host: 'https://us.i.posthog.com',
	},
	contactEmail: null as string | null,
}
