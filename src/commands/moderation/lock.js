const { ok } = require('../../lib/util');

module.exports = {
	name: 'lock',
	description: 'Bloquea el canal para que nadie pueda escribir',
	usage: '[#canal]',
	perms: ['ManageChannels'],
	options: [{ name: 'canal', type: 'channel', description: 'Canal (por defecto este)' }],
	async run(ctx) {
		const channel = ctx.get('canal') || ctx.channel;
		await channel.permissionOverwrites.edit(ctx.guild.roles.everyone, { SendMessages: false }, { reason: `Lock por ${ctx.user.tag}` });
		return ctx.reply(ok(`🔒 ${channel} bloqueado.`));
	},
};
