const { forEmoji, repliedImage } = require('../../lib/image');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'emoji',
	aliases: ['addemoji', 'steal'],
	description: 'Create an emoji from an image (attach it), an image link or another server\'s emoji',
	usage: '<name> (attach an image)  |  <name> <link or :emoji:>',
	perms: ['ManageGuildExpressions'],
	options: [
		{ name: 'name', type: 'string', required: true, description: 'Emoji name' },
		{ name: 'image', type: 'attachment', description: 'Image for the emoji' },
		{ name: 'source', type: 'string', description: 'Image link or a custom emoji to copy' },
	],
	async run(ctx) {
		const name = ctx.get('name').replace(/[^\w]/g, '_').slice(0, 32);
		if (name.length < 2) return ctx.reply(fail('The name needs at least 2 letters or numbers.'));

		// Image from: attachment, custom emoji, or link (prefix: anywhere in the message)
		const text = ctx.message ? ctx.message.content : (ctx.get('source') ?? '');
		const custom = text.match(/<(a?):\w+:(\d+)>/);
		const link = text.match(/https?:\/\/\S+/i)?.[0];
		const url = ctx.get('image')?.url
			?? (custom ? `https://cdn.discordapp.com/emojis/${custom[2]}.${custom[1] ? 'gif' : 'png'}` : null)
			?? link
			?? await repliedImage(ctx);
		if (!url) return ctx.reply(fail(`Attach an image. Example: \`${ctx.prefix} emoji ${name}\` with a photo.`));

		await ctx.defer();
		try {
			const attachment = await forEmoji(url);
			const emoji = await ctx.guild.emojis.create({ attachment, name, reason: `emoji by ${ctx.user.tag}` });
			return ctx.reply(ok(`Emoji created: ${emoji} \`:${emoji.name}:\``));
		} catch (err) {
			return ctx.reply(fail(`Couldn't create the emoji: ${err.message}`));
		}
	},
};
