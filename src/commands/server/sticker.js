const { forSticker, repliedImage } = require('../../lib/image');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'sticker',
	aliases: ['addsticker'],
	description: 'Create a sticker from an image, GIF or video (attach it, reply to it, or send a link)',
	usage: '<name> (attach an image)',
	perms: ['ManageGuildExpressions'],
	options: [
		{ name: 'name', type: 'string', required: true, rest: true, description: 'Sticker name' },
		{ name: 'image', type: 'attachment', description: 'Image for the sticker' },
	],
	async run(ctx) {
		let name = (ctx.get('name') ?? '').trim();
		// A link typed after the name is the image, not part of the name
		const link = name.match(/https?:\/\/\S+/i)?.[0];
		if (link) name = name.replace(link, '').trim();
		name = name.slice(0, 30);
		if (name.length < 2) return ctx.reply(fail('The name needs at least 2 characters.'));

		const url = ctx.get('image')?.url ?? link ?? await repliedImage(ctx);
		if (!url) return ctx.reply(fail(`Attach an image. Example: \`${ctx.prefix} sticker ${name}\` with a photo.`));

		await ctx.defer();
		try {
			const { buffer, name: file } = await forSticker(url);
			const sticker = await ctx.guild.stickers.create({
				description: `Added by ${ctx.user.username}`,
				file: { attachment: buffer, name: file },
				name,
				reason: `sticker by ${ctx.user.tag}`,
				tags: 'star',
			});
			await ctx.reply(ok(`Sticker **${sticker.name}** created!`));
			return ctx.channel.send({ stickers: [sticker.id] }).catch(() => {});
		} catch (err) {
			return ctx.reply(fail(`Couldn't create the sticker: ${err.message}`));
		}
	},
};
