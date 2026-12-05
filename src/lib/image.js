// Download an image and fit it to Discord's emoji / sticker limits
const { createCanvas, loadImage } = require('@napi-rs/canvas');

async function fetchImage(url) {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`Couldn't download the image (${res.status}).`);
	const type = res.headers.get('content-type') ?? '';
	const buffer = Buffer.from(await res.arrayBuffer());
	return { buffer, isGif: type.includes('gif') || /\.gif(\?|$)/i.test(url) };
}

// Draw the image centred inside a size x size transparent square
async function squarePng(buffer, size) {
	const img = await loadImage(buffer);
	const canvas = createCanvas(size, size);
	const ctx = canvas.getContext('2d');
	const scale = Math.min(size / img.width, size / img.height);
	const w = img.width * scale;
	const h = img.height * scale;
	ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
	return canvas.toBuffer('image/png');
}

// Emoji: max 256 KB
async function forEmoji(url) {
	const { buffer, isGif } = await fetchImage(url);
	if (buffer.length <= 256 * 1024) return buffer;
	if (isGif) throw new Error('That GIF is bigger than 256 KB, Discord won\'t accept it as an emoji.');
	return squarePng(buffer, 128);
}

// Sticker: PNG/APNG/GIF, 320x320, max 512 KB
async function forSticker(url) {
	const { buffer, isGif } = await fetchImage(url);
	if (isGif) {
		if (buffer.length > 512 * 1024) throw new Error('That GIF is bigger than 512 KB, Discord won\'t accept it as a sticker.');
		return { buffer, name: 'sticker.gif' };
	}
	let png = await squarePng(buffer, 320);
	if (png.length > 512 * 1024) png = await squarePng(buffer, 240);
	return { buffer: png, name: 'sticker.png' };
}

module.exports = { forEmoji, forSticker };
