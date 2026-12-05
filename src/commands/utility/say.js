const { PermissionsBitField } = require('discord.js');

module.exports = {
	name: 'say',
	description: 'El bot repite lo que escribas',
	usage: '<texto>',
	perms: ['ManageMessages'],
	options: [{ name: 'texto', type: 'string', required: true, rest: true, description: 'Lo que dirá el bot' }],
	async run(ctx) {
		const text = ctx.get('texto').slice(0, 2000);
		// Only people who can ping @everyone may make the bot ping
		const canPing = ctx.member.permissions.has(PermissionsBitField.Flags.MentionEveryone);
		const allowedMentions = canPing ? { parse: ['users', 'roles', 'everyone'] } : { parse: [] };
		if (ctx.isSlash) {
			await ctx.channel.send({ allowedMentions, content: text });
			return ctx.reply({ content: '✅ Enviado.' }, { ephemeral: true });
		}
		await ctx.message.delete().catch(() => {});
		return ctx.channel.send({ allowedMentions, content: text });
	},
};
