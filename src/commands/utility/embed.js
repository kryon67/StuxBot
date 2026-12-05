const { EmbedBuilder } = require('discord.js');
const { fail, isUrl, parseColor } = require('../../lib/util');

module.exports = {
	name: 'embed',
	description: 'Send an embed: title | description | #color | image',
	usage: 'Title | Description | #40E0D0 | https://image.png',
	perms: ['ManageMessages'],
	options: [{ name: 'content', type: 'string', required: true, rest: true, description: 'Title | Description | #color | image url' }],
	async run(ctx) {
		const [title, description, color, image] = ctx.get('content').split('|').map(s => s.trim());
		if (!title && !description) return ctx.reply(fail('Add at least a title or a description.'));
		const e = new EmbedBuilder().setColor(parseColor(color) || '#40E0D0');
		if (title) e.setTitle(title.slice(0, 256));
		if (description) e.setDescription(description.replace(/\\n/g, '\n').slice(0, 4000));
		if (isUrl(image)) e.setImage(image);
		await ctx.channel.send({ embeds: [e] });
		if (ctx.isSlash) return ctx.reply({ content: '✅ Sent.' }, { ephemeral: true });
		return ctx.message.delete().catch(() => {});
	},
};
