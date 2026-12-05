const { AttachmentBuilder } = require('discord.js');
const sharp = require('sharp');
const { findImage } = require('../../lib/image');
const { fail } = require('../../lib/util');

// Turn any image (PNG, JPG, WEBP, animated WEBP, sticker) into a .gif you can save as a Discord GIF
module.exports = {
	name: 'gif',
	aliases: ['togif'],
	description: 'Turn an image into a GIF',
	usage: '(attach, reply to, or use the last image)',
	extra: [
		'`st gif` with an image attached',
		'Reply to a message with an image and type `st gif`',
		'With nothing, it uses the last image in the channel.',
	].join('\n'),
	options: [
		{ name: 'image', type: 'attachment', description: 'Image (default: replied or last image in the channel)' },
	],
	async run(ctx) {
		const url = await findImage(ctx, ctx.get('image'));
		if (!url) return ctx.reply(fail('I couldn\'t find an image. Attach one or reply to one.'));
		await ctx.defer();
		try {
			const res = await fetch(url);
			if (!res.ok) throw new Error(`couldn't download the image (${res.status})`);
			const input = Buffer.from(await res.arrayBuffer());

			// Keep animation if the source has it; cap the size so it stays under Discord's limit
			let side = 640;
			let gif;
			do {
				gif = await sharp(input, { animated: true, limitInputPixels: false })
					.resize(side, side, { fit: 'inside', withoutEnlargement: true })
					.gif({ effort: 7, dither: 0.6 })
					.toBuffer();
				side = Math.floor(side * 0.75);
			} while (gif.length > 9.5 * 1024 * 1024 && side >= 120);

			const file = new AttachmentBuilder(gif, { name: 'stux.gif' });
			return ctx.reply({ content: `🎞️ GIF for ${ctx.user}`, embeds: [], files: [file] });
		} catch (err) {
			return ctx.reply(fail(`Couldn't make the GIF: ${err.message}`));
		}
	},
};
