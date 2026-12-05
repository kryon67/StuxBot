const db = require('../../lib/db');
const { ok } = require('../../lib/util');

module.exports = {
	name: 'logs',
	description: 'Canal donde se registran bans, kicks, mensajes borrados, etc. (vacío = apagar)',
	usage: '[#canal]',
	perms: ['ManageGuild'],
	options: [{ name: 'canal', type: 'channel', description: 'Canal de logs' }],
	async run(ctx) {
		const channel = ctx.get('canal');
		await db.updateConfig(ctx.guild.id, { logs: { channel: channel?.id ?? null } });
		return ctx.reply(ok(channel ? `Los logs se mandarán a ${channel}.` : 'Logs desactivados.'));
	},
};
