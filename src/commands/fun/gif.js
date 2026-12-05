const { AttachmentBuilder } = require('discord.js');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const sharp = require('sharp');
const { emojisIn, mediaFrom, waitForMessage } = require('../../lib/image');
const { run } = require('../../lib/media');
const { fail } = require('../../lib/util');

const MAX_GIF = 9.5 * 1024 * 1024; // Discord's 10 MB upload limit, with headroom
const MAX_INPUT = 60 * 1024 * 1024;

async function download(url) {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`couldn't download it (${res.status})`);
	const size = Number(res.headers.get('content-length') || 0);
	if (size > MAX_INPUT) throw new Error('that file is too big (max 60 MB)');
	return Buffer.from(await res.arrayBuffer());
}

// Image (also animated WEBP/GIF) -> GIF with sharp
async function imageToGif(input) {
	let side = 640;
	let gif;
	do {
		gif = await sharp(input, { animated: true, limitInputPixels: false })
			.resize(side, side, { fit: 'inside', withoutEnlargement: true })
			.gif({ dither: 0.6, effort: 7 })
			.toBuffer();
		side = Math.floor(side * 0.75);
	} while (gif.length > MAX_GIF && side >= 120);
	return gif;
}

// Video or APNG sticker -> GIF with ffmpeg (first 15s, smaller each try until it fits)
async function videoToGif(input, ext) {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stuxgif-'));
	try {
		const src = path.join(dir, `in.${ext}`);
		const out = path.join(dir, 'out.gif');
		fs.writeFileSync(src, input);
		for (const [width, fps] of [[480, 15], [400, 12], [320, 10], [240, 8]]) {
			const filter = `fps=${fps},scale='min(${width},iw)':-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`;
			await run('ffmpeg', ['-y', '-v', 'error', '-t', '15', '-i', src, '-filter_complex', filter, '-loop', '0', out], { timeoutMs: 120e3 });
			const gif = fs.readFileSync(out);
			if (gif.length <= MAX_GIF) return gif;
		}
		throw new Error('the GIF is still too big, try a shorter video');
	} finally {
		fs.rmSync(dir, { force: true, recursive: true });
	}
}

// Find what to convert: attachment > emoji in the command > replied message > ask for it
async function pickMedia(ctx) {
	const att = ctx.get('file');
	if (att?.url) {
		const isVideo = att.contentType?.startsWith('video/') || /\.(mp4|mov|webm|mkv|m4v)(\?|$)/i.test(att.name ?? '');
		return { kind: isVideo ? 'video' : 'image', url: att.url };
	}
	const emoji = emojisIn(ctx.message?.content ?? ctx.get('emoji') ?? '')[0];
	if (emoji) return { kind: 'image', url: emoji.url };
	if (ctx.message?.reference?.messageId) {
		const ref = await ctx.message.fetchReference().catch(() => null);
		const m = ref && mediaFrom(ref);
		if (m) return m;
	}
	const msg = await waitForMessage(ctx, 'Send the sticker, emoji, image or video now', m => mediaFrom(m));
	return msg ? mediaFrom(msg) : null;
}

module.exports = {
	name: 'gif',
	aliases: ['togif'],
	description: 'Turn an image, video, emoji or sticker into a GIF',
	usage: '[emoji]   (attach a file, reply to one, or send it after)',
	extra: [
		'`st gif` with an image or video attached',
		'`st gif :emoji:` with a custom emoji',
		'Reply to a message with an image, video or sticker and type `st gif`',
		'Just `st gif`: the bot asks you to send the sticker/image/video next.',
		'Videos: the first 15 seconds.',
	].join('\n'),
	options: [
		{ name: 'file', type: 'attachment', description: 'Image or video' },
		{ name: 'emoji', type: 'string', description: 'A custom emoji' },
	],
	async run(ctx) {
		const media = await pickMedia(ctx);
		if (!media) return ctx.reply(fail('I didn\'t get anything to turn into a GIF.'));
		if (media.error) return ctx.reply(fail(media.error));
		await ctx.defer();
		try {
			const input = await download(media.url);
			const gif = media.kind === 'image'
				? await imageToGif(input)
				: await videoToGif(input, media.kind === 'apng' ? 'png' : 'mp4');
			const file = new AttachmentBuilder(gif, { name: 'stux.gif' });
			return ctx.reply({ content: `🎞️ GIF for ${ctx.user}`, embeds: [], files: [file] });
		} catch (err) {
			return ctx.reply(fail(`Couldn't make the GIF: ${err.message}`));
		}
	},
};
