const principles = [
	{
		title: 'Works offline',
		body: 'The Bible translations, dictionary and fonts come with the app.',
	},
	{
		title: 'No account',
		body: 'There is nothing to sign up for, and nothing reports back.',
	},
	{
		title: 'If you don’t like something, fork it',
		body: 'Steal our code (legally). Change anything and everything to make it perfect for you.',
	},
]

export default function Principles() {
	return (
		<section aria-labelledby="principles-title" className="py-28 md:py-28">
			<div className="mx-auto max-w-6xl px-6">
				<h2
					id="principles-title"
					data-reveal
					className="text-ink max-w-[18ch] text-[clamp(32px,3.8vw,52px)] font-semibold leading-[1.05] tracking-[-0.03em] text-balance"
				>
					Built for focused study
				</h2>
				<dl className="mt-16 grid gap-x-12 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
					{principles.map((item, i) => (
						<div
							key={item.title}
							data-reveal
							style={{ '--d': `${(i % 3) * 70}ms` } as React.CSSProperties}
						>
							<dt className="text-ink text-xl font-semibold">{item.title}</dt>
							<dd className="text-ink/80 mt-3 text-[17px] leading-relaxed">{item.body}</dd>
						</div>
					))}
				</dl>
			</div>
		</section>
	)
}
