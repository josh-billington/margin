import js from '@eslint/js'
import tseslint from 'typescript-eslint'

export default tseslint.config(
	{
		ignores: [
			// Local rrweb walkthrough runs (kept out of git by .git/info/exclude).
			'.walkthrough/**',
			'**/data/raw/**',
			'**/out/**',
			'apps/mcp/dist/**',
			'**/release/**',
			'**/test-results/**',
			'**/playwright-report/**',
			'**/storybook-static/**',
			'**/node_modules/**',
			'apps/ipad/www/**',
			'apps/web/dist/**',
			'**/.wrangler/**',
			'apps/ipad/ios/**',
			'site/**',
			'docs/**',
			'video/**',
			'.audit/**',
			'.claude/**',
		],
	},
	js.configs.recommended,
	...tseslint.configs.recommended,
	{ files: ['**/*.{ts,tsx}'], rules: { '@typescript-eslint/consistent-type-imports': 'error' } },
	{
		files: ['packages/services/**/*.{ts,tsx}'],
		rules: {
			'no-restricted-imports': [
				'error',
				{ patterns: ['node:*', 'electron', 'better-sqlite3', 'chokidar'] },
			],
		},
	},
	{
		files: ['packages/core/**/*.{ts,tsx}'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					paths: [
						{
							name: 'lucide-react',
							message: 'Use Icon from @margin/ui, so the icon library stays one mapping file.',
						},
						{
							name: 'sonner',
							message: 'Use toast and Toaster from @margin/ui/toast.',
						},
						{
							name: 'cmdk',
							message: 'Use Command from @margin/ui.',
						},
					],
					patterns: [
						{
							group: ['@radix-ui/*'],
							message: 'Use the matching component from @margin/ui.',
						},
					],
				},
			],
			// Radio and checkbox inputs stay raw: CheckRow covers the labelled checkbox row only.
			'no-restricted-syntax': [
				'error',
				{
					selector: 'JSXOpeningElement[name.name=/^(button|select)$/]',
					message: 'Use Button, IconButton or Select from @margin/ui.',
				},
				{
					selector:
						"JSXOpeningElement[name.name='input']:not(:has(JSXAttribute[name.name='type'] > Literal[value=/^(radio|checkbox)$/]))",
					message:
						'Use TextField or CheckRow from @margin/ui. A file, hidden or range input with no component yet: disable this line and say why.',
				},
			],
		},
	},
	{
		files: ['packages/ui/**/*.{ts,tsx}'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					paths: [
						{ name: 'zustand', message: 'Keep state in core; take it through props.' },
						{ name: 'tldraw', message: 'Keep the canvas in core; @margin/ui is plain React.' },
						{ name: '@margin/contract', message: '@margin/ui knows nothing of the app.' },
						{ name: '@margin/core', message: '@margin/ui knows nothing of the app.' },
					],
					patterns: [
						{
							group: ['zustand/*', 'tldraw/*', '@shared/*', '@margin/contract/*', '@margin/core/*'],
							message: '@margin/ui knows nothing of the app: take what it needs through props.',
						},
					],
				},
			],
			'no-restricted-syntax': [
				'error',
				{
					selector: "MemberExpression[object.name='window'][property.name='margin']",
					message: '@margin/ui has no access to the app bridge: take what it needs through props.',
				},
			],
		},
	},
	// Study JSON read back from disk is inspected loosely in end-to-end tests.
	{ files: ['**/e2e/**/*.ts'], rules: { '@typescript-eslint/no-explicit-any': 'off' } },
)
