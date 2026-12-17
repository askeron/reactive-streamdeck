'use strict';

// Smoke test: checks that all native dependencies load and that every icon type renders.
// It intentionally does not require index.js, because that would open (and clear) a connected Stream Deck.

const assert = require('assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFileSync } = require('child_process')

const sharp = require('sharp')
const iconRenderer = require('../icon-renderer.js')

const ICON_SIZE = 72
const RAW_SIZE = ICON_SIZE * ICON_SIZE * 3

async function main() {
	// syntax check of the modules that are not loaded here
	for (const file of ['index.js', 'webview.js']) {
		execFileSync(process.execPath, ['--check', path.join(__dirname, '..', file)])
	}

	// loads node-hid (native)
	require('elgato-stream-deck')

	const imagePath = path.join(os.tmpdir(), `reactive-streamdeck-smoke-${process.pid}.png`)
	await sharp({ create: { width: 100, height: 100, channels: 3, background: { r: 0, g: 128, b: 255 } } })
		.png()
		.toFile(imagePath)

	try {
		const icons = {
			text: { type: 'text', text: 'Hello\nWorld', textColor: 'yellow', backgroundColor: 'blue' },
			square: { type: 'square', color: { r: 255, g: 0, b: 0 } },
			blank: { type: 'blank' },
			image: { type: 'image', relativePath: imagePath },
			imageWithLabels: {
				type: 'image',
				relativePath: imagePath,
				labels: [
					{ text: 'top', position: { top: 0, left: 0, bottom: 0.3, right: 1 } },
					{ text: ' ', position: { top: 0.7, left: 0, bottom: 1, right: 1 }, color: 'red', backgroundColor: 'white' },
				],
			},
		}

		for (const [name, icon] of Object.entries(icons)) {
			const raw = await iconRenderer.getIconRawBuffer(icon, ICON_SIZE)
			assert.strictEqual(raw.length, RAW_SIZE, `${name}: unexpected raw buffer size`)
			const png = await (await iconRenderer.getIconSharp(icon, ICON_SIZE)).png().toBuffer()
			const meta = await sharp(png).metadata()
			assert.deepStrictEqual([meta.width, meta.height], [ICON_SIZE, ICON_SIZE], `${name}: unexpected png size`)
			console.log(`ok - ${name}`)
		}

		const blank = await iconRenderer.getIconBufferBlank(ICON_SIZE)
		assert.strictEqual(blank.length, RAW_SIZE, 'blank fallback: unexpected raw buffer size')
		assert.ok(blank.every(byte => byte === 0), 'blank fallback: expected only black pixels')
		console.log('ok - blank fallback')

		await assert.rejects(iconRenderer.getIconRawBuffer({ type: 'unknown' }, ICON_SIZE), /illegal icon type/)
		console.log('ok - unknown icon type is rejected')
	} finally {
		fs.rmSync(imagePath, { force: true })
	}
}

main().catch(error => {
	console.error(error)
	process.exit(1)
})
