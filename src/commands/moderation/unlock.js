const { ok } = require('../../lib/util');

module.exports = {
	name: 'unlock',
	description: 'Desbloquea el canal',
	usage: '[#canal]',
	perms: ['ManageChannels'],
	options: [{ name: 'canal', type: 'channel', description: 'Canal (por defecto este)' }],
	async run(ctx) {
		const channel = ctx.get('canal') || ctx.channel;
		await channel.permissionOverwrites.edit(ctx.guild.roles.everyone, { SendMessages: null }, { reason: `Unlock por ${ctx.user.tag}` });
		return ctx.reply(ok(`🔓 ${channel} desbloqueado.`));
	},
};
