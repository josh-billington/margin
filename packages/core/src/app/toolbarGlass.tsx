import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { LENS_SHIFT, lensField } from './lensField'
import { cx, glassMediaQuery } from '@margin/ui'
import { toolbarLensDefs } from './Toolbar.css'

/*
 * The floating canvas toolbar's refraction, on the Mac: an SVG lens (feDisplacementMap through
 * `backdrop-filter: url()`, which only Chromium renders) bends the canvas at the toolbar's rim and
 * leaves its middle undistorted, ahead of the glass frost (Toolbar.css.ts). The iPad's WebKit can't
 * filter a backdrop through SVG; on the web the lens is on in Chromium browsers only. Where glass is off the filter is defined but not used.
 */

const supported = () => {
	const { kind } = window.margin.platform
	if (kind === 'mac') return true
	if (kind !== 'web') return false
	const brands = (navigator as { userAgentData?: { brands?: { brand: string }[] } }).userAgentData
		?.brands
	return brands?.some(({ brand }) => brand === 'Chromium') ?? false
}

interface Lens {
	id: string
	width: number
	height: number
	radius: number
	map: string
}

function lensMap(width: number, height: number, radius: number) {
	// Map pixels per CSS px; above 2 buys nothing on a Retina display.
	const scale = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
	const { columns, rows, data } = lensField(width, height, radius, scale)
	const canvas = document.createElement('canvas')
	canvas.width = columns
	canvas.height = rows
	const context = canvas.getContext('2d')
	if (!context) return ''
	context.putImageData(new ImageData(data, columns, rows), 0, 0)
	return canvas.toDataURL()
}

let lensVersion = 0

/**
 * Wires the lens into the toolbar: returns the props for its root and the SVG filter to render
 * inside it, or nothing off the Mac. The map follows the toolbar's size.
 */
export function useToolbarGlass() {
	const [on] = useState(supported)
	const ref = useRef<HTMLDivElement>(null)
	const [lens, setLens] = useState<Lens | null>(null)

	useLayoutEffect(() => {
		const element = ref.current
		if (!on || !element) {
			setLens(null)
			return
		}
		const measure = () => {
			const { width, height } = element.getBoundingClientRect()
			const radius = Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0
			setLens((previous) =>
				previous &&
				previous.width === width &&
				previous.height === height &&
				previous.radius === radius
					? previous
					: {
							id: `toolbar-lens-${++lensVersion}`,
							width,
							height,
							radius,
							map: lensMap(width, height, radius),
						},
			)
		}
		measure()
		const observer = new ResizeObserver(measure)
		observer.observe(element)
		// Glass turning on or off reshapes the toolbar (a capsule or a rounded rectangle) at one size:
		// the window's material changing, or Reduce Transparency or Increase Contrast. Measure a frame
		// later, once <html data-glass> (glass.ts, another listener) and the styles have followed.
		let frame = 0
		const remeasure = () => {
			cancelAnimationFrame(frame)
			frame = requestAnimationFrame(measure)
		}
		const unsubscribe = window.margin.glass.onChange(remeasure)
		const media = window.matchMedia(glassMediaQuery)
		media.addEventListener('change', remeasure)
		return () => {
			observer.disconnect()
			unsubscribe()
			media.removeEventListener('change', remeasure)
			cancelAnimationFrame(frame)
		}
	}, [on])

	const props = lens ? { style: { '--toolbar-lens': `url(#${lens.id})` } as CSSProperties } : {}
	const defs =
		on && lens ? (
			<svg
				className={cx(toolbarLensDefs, 'toolbar-lens-defs')}
				aria-hidden="true"
				width="0"
				height="0"
			>
				<filter
					id={lens.id}
					x="0"
					y="0"
					width={lens.width}
					height={lens.height}
					filterUnits="userSpaceOnUse"
					primitiveUnits="userSpaceOnUse"
					colorInterpolationFilters="sRGB"
				>
					<feImage
						href={lens.map}
						x="0"
						y="0"
						width={lens.width}
						height={lens.height}
						preserveAspectRatio="none"
						result="map"
					/>
					<feDisplacementMap
						in="SourceGraphic"
						in2="map"
						scale={2 * LENS_SHIFT}
						xChannelSelector="R"
						yChannelSelector="G"
					/>
				</filter>
			</svg>
		) : null
	return { ref, props, defs }
}
