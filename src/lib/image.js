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

// First image in a message: attachment, embed image or sticker
function imageFrom(msg) {
	const file = msg.attachments.find(a => a.contentType?.startsWith('image/') || /\.(png|jpe?g|webp|gif)(\?|$)/i.test(a.name ?? ''));
	if (file) return file.url;
	const e = msg.embeds.find(x => x.image?.url || x.thumbnail?.url);
	if (e) return e.image?.url ?? e.thumbnail.url;
	const st = msg.stickers.first();
	if (st && st.format !== 3) return st.url; // 3 = Lottie, not an image
	return null;
}

// Image in the message this one replies to (null if none)
async function repliedImage(ctx) {
	if (!ctx.message?.reference?.messageId) return null;
	const ref = await ctx.message.fetchReference().catch(() => null);
	return ref ? imageFrom(ref) : null;
}

// Image for a command: attachment > replied message > last image in the channel
async function findImage(ctx, attachment) {
	if (attachment?.url) return attachment.url;
	if (ctx.message?.reference?.messageId) {
		const ref = await ctx.message.fetchReference().catch(() => null);
		const url = ref && imageFrom(ref);
		if (url) return url;
	}
	const recent = await ctx.channel.messages.fetch({ limit: 50 }).catch(() => null);
	for (const m of recent?.values() ?? []) {
		if (ctx.message && m.id === ctx.message.id) continue;
		const url = imageFrom(m);
		if (url) return url;
	}
	return null;
}

// ---------------------------------------------------------------------------
// Media pickers for st gif / stealemoji / stealsticker
// ---------------------------------------------------------------------------

const VIDEO_EXT = /\.(mp4|mov|webm|mkv|m4v)(\?|$)/i;

// Custom emojis written in a text: [{ animated, id, name, url }]
function emojisIn(text = '') {
	return [...text.matchAll(/<(a?):(\w{2,32}):(\d{17,20})>/g)].map(([, a, name, id]) => ({
		animated: !!a,
		id,
		name,
		url: `https://cdn.discordapp.com/emojis/${id}.${a ? 'gif' : 'png'}?size=512`,
	}));
}

// First image, video, sticker or custom emoji in a message: { url, kind: 'image' | 'video' | 'apng' }
function mediaFrom(msg) {
	const file = msg.attachments.find(a => a.contentType?.startsWith('video/') || VIDEO_EXT.test(a.name ?? ''));
	if (file) return { kind: 'video', url: file.url };
	const st = msg.stickers.first();
	if (st) {
		if (st.format === 3) return { error: 'That sticker is a Lottie animation, it can\'t be turned into a GIF.' };
		return { kind: st.format === 2 ? 'apng' : 'image', url: st.url };
	}
	const vid = msg.embeds.find(e => e.video?.url);
	if (vid) return { kind: 'video', url: vid.video.url };
	const img = imageFrom(msg);
	if (img) return { kind: 'image', url: img };
	const emoji = emojisIn(msg.content)[0];
	if (emoji) return { kind: 'image', url: emoji.url };
	return null;
}

// Ask the user to send something and wait for their next message (30s)
async function waitForMessage(ctx, prompt, test) {
	await ctx.reply({ embeds: [require('./util').embed().setDescription(`⏳ ${prompt} (30s)`)] });
	const got = await ctx.channel.awaitMessages({
		filter: m => m.author.id === ctx.user.id && !!test(m),
		max: 1,
		time: 30e3,
	}).catch(() => null);
	return got?.first() ?? null;
}

module.exports = { emojisIn, findImage, forEmoji, forSticker, imageFrom, mediaFrom, repliedImage, waitForMessage };
