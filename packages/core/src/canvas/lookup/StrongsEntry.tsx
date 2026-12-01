import { Button, cx } from '@margin/ui'
import { useState } from 'react'
import type { DictionaryBodyProps } from './dictionaries'
import { tidy, withReferences } from './references'
import { lookupCollapsed, lookupDefinition, lookupFacts } from './LookupPopover.css'

/** Renderings longer than this collapse to two lines with a "Show all" toggle. */
const RENDERINGS_FIT = 90

/** Strong's renderings end with "Compare H3050 (…), H3069 (…)." — pull that into its own row. */
function splitRenderings(renderings: string) {
	const match = /^(.*?)[.;,]?\s*Compare\s+((?:[HG]\d|names\b).*)$/s.exec(renderings)
	return match
		? { renderings: tidy(match[1] ?? ''), related: tidy(match[2] ?? '') }
		: { renderings: tidy(renderings), related: '' }
}

export function StrongsEntry({ entry, follow }: DictionaryBodyProps) {
	const [expanded, setExpanded] = useState(false)
	const parts = entry.renderings ? splitRenderings(entry.renderings) : null
	const long = !!parts && parts.renderings.length > RENDERINGS_FIT
	return (
		<>
			<p className={lookupDefinition}>
				{entry.definition
					? withReferences(tidy(entry.definition), follow)
					: 'This dictionary has no definition for this word.'}
			</p>
			{(parts?.renderings || entry.derivation || parts?.related) && (
				<dl className={cx(lookupFacts, 'lookup-facts')}>
					{parts?.renderings && (
						<>
							<dt>KJV</dt>
							<dd>
								<span className={long && !expanded ? lookupCollapsed : undefined}>
									{parts.renderings}
								</span>
								{long && (
									<Button
										variant="text"
										aria-expanded={expanded}
										onClick={() => setExpanded(!expanded)}
									>
										{expanded ? 'Show less' : 'Show all'}
									</Button>
								)}
							</dd>
						</>
					)}
					{entry.derivation && (
						<>
							<dt>Origin</dt>
							<dd>{withReferences(tidy(entry.derivation), follow)}</dd>
						</>
					)}
					{parts?.related && (
						<>
							<dt>Compare</dt>
							<dd>{withReferences(parts.related, follow)}</dd>
						</>
					)}
				</dl>
			)}
		</>
	)
}
