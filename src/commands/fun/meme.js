const { AttachmentBuilder } = require('discord.js');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
require('../../lib/card'); // registers the StuxBold font
const { findImage } = require('../../lib/image');
const { fail } = require('../../lib/util');

// Split text into lines that fit, shrinking the font if needed
function layout(ctx, text, width, maxHeight, start) {
	for (let size = start; size >= 14; size -= 2) {
		ctx.font = `${size}px StuxBold, StuxEmoji, sans-serif`;
		const lines = [];
		let line = '';
		for (const word of text.split(/\s+/)) {
			const tryLine = line ? `${line} ${word}` : word;
			if (ctx.measureText(tryLine).width <= width || !line) line = tryLine;
			else {
				lines.push(line);
				line = word;
			}
		}
		if (line) lines.push(line);
		const lineH = size * 1.1;
		const fits = lines.every(l => ctx.measureText(l).width <= width);
		if (fits && lines.length * lineH <= maxHeight) return { lineH, lines, size };
	}
	return { lineH: 15, lines: [text], size: 14 };
}

function drawBlock(ctx, text, W, H, where) {
	if (!text) return;
	const pad = W * 0.04;
	const { lines, lineH, size } = layout(ctx, text.toUpperCase(), W - pad * 2, H * 0.3, Math.round(W / 9));
	ctx.lineWidth = Math.max(2, size / 8);
	ctx.textAlign = 'center';
	ctx.textBaseline = 'top';
	let y = where === 'top' ? pad : H - pad - lines.length * lineH;
	for (const l of lines) {
		ctx.strokeText(l, W / 2, y);
		ctx.fillText(l, W / 2, y);
		y += lineH;
	}
}

module.exports = {
	name: 'meme',
	description: 'Make a meme: text on top, a comma puts the rest at the bottom',
	usage: '<top text>[, bottom text]   (attach, reply to, or use the last image)',
	extra: [
		'`st meme when the code works` → text on top',
		'`st meme when the code works, on the first try` → top and bottom',
		'`st meme , only bottom text` → only bottom',
		'Image: attach one, reply to a message with one, or it uses the last image in the channel.',
	].join('\n'),
	options: [
		{ name: 'text', type: 'string', required: true, rest: true, description: 'Top text, bottom text (comma splits them)' },
		{ name: 'image', type: 'attachment', description: 'Image (default: last image in the channel)' },
	],
	async run(ctx) {
		const raw = ctx.get('text').trim();
		const i = raw.indexOf(',');
		const top = (i === -1 ? raw : raw.slice(0, i)).trim();
		const bottom = (i === -1 ? '' : raw.slice(i + 1)).trim();
		if (!top && !bottom) return ctx.reply(fail('Write some text.'));

		const url = await findImage(ctx, ctx.get('image'));
		if (!url) return ctx.reply(fail('I couldn\'t find an image. Attach one or reply to one.'));

		await ctx.defer();
		let img;
		try {
			img = await loadImage(Buffer.from(await (await fetch(url)).arrayBuffer()));
		} catch {
			return ctx.reply(fail('I couldn\'t open that image.'));
		}
		// Keep it a sensible size
		const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
		const W = Math.max(200, Math.round(img.width * scale));
		const H = Math.round(img.height * (W / img.width));
		const canvas = createCanvas(W, H);
		const c = canvas.getContext('2d');
		c.drawImage(img, 0, 0, W, H);
		c.fillStyle = '#FFFFFF';
		c.strokeStyle = '#000000';
		c.lineJoin = 'round';
		drawBlock(c, top, W, H, 'top');
		drawBlock(c, bottom, W, H, 'bottom');

		const file = new AttachmentBuilder(canvas.toBuffer('image/png'), { name: 'meme.png' });
		return ctx.reply({ content: null, embeds: [], files: [file] });
	},
};
