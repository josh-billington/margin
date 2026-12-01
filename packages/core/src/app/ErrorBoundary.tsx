import { Button, cx } from '@margin/ui'
import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { renderError } from './ErrorBoundary.css'

export class ErrorBoundary extends Component<
	{ children: ReactNode; message: string; className?: string },
	{ failed: boolean }
> {
	state = { failed: false }
	static getDerivedStateFromError() {
		return { failed: true }
	}
	componentDidCatch(error: Error, info: ErrorInfo) {
		console.error('Margin could not render a panel', error, info.componentStack)
	}
	render() {
		if (!this.state.failed) return this.props.children
		return (
			<div className={cx(renderError, this.props.className)} role="alert">
				<p>{this.props.message}</p>
				<Button onClick={() => this.setState({ failed: false })}>Try again</Button>
			</div>
		)
	}
}
