const { PermissionsBitField } = require('discord.js');

module.exports = {
	name: 'say',
	description: 'Make the bot say something',
	usage: '<text>',
	perms: ['ManageMessages'],
	options: [{ name: 'text', type: 'string', required: true, rest: true, description: 'What the bot will say' }],
	async run(ctx) {
		const text = ctx.get('text').slice(0, 2000);
		// Only people who can ping @everyone may make the bot ping
		const canPing = ctx.member.permissions.has(PermissionsBitField.Flags.MentionEveryone);
		const allowedMentions = canPing ? { parse: ['users', 'roles', 'everyone'] } : { parse: [] };
		if (ctx.isSlash) {
			await ctx.channel.send({ allowedMentions, content: text });
			return ctx.reply({ content: '✅ Sent.' }, { ephemeral: true });
		}
		await ctx.message.delete().catch(() => {});
		return ctx.channel.send({ allowedMentions, content: text });
	},
};
