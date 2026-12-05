const db = require('../../lib/db');
const { ok, fail, info, fillTemplate } = require('../../lib/util');

module.exports = {
	name: 'leave',
	aliases: ['despedida'],
	description: 'Configura el mensaje cuando alguien sale',
	usage: '<on|off|canal|mensaje|test> [valor]',
	perms: ['ManageGuild'],
	extra: 'Variables: `{username}` `{server}` `{count}`',
	options: [
		{ name: 'accion', type: 'string', required: true, choices: ['on', 'off', 'canal', 'mensaje', 'test'], description: 'Qué cambiar' },
		{ name: 'valor', type: 'string', rest: true, description: 'Nuevo valor' },
	],
	async run(ctx) {
		const action = ctx.get('accion').toLowerCase();
		const value = ctx.get('valor')?.trim() ?? '';
		const id = ctx.guild.id;
		const l = (await db.getConfig(id)).leave;
		switch (action) {
			case 'on':
				if (!l.channel) return ctx.reply(fail(`Primero elige el canal: \`${ctx.prefix} leave canal #canal\``));
				await db.updateConfig(id, { leave: { enabled: true } });
				return ctx.reply(ok('Despedidas **activadas**.'));
			case 'off':
				await db.updateConfig(id, { leave: { enabled: false } });
				return ctx.reply(ok('Despedidas **desactivadas**.'));
			case 'canal': {
				const chId = value.match(/(\d{17,20})/)?.[1];
				const channel = chId && ctx.guild.channels.cache.get(chId);
				if (!channel?.isTextBased()) return ctx.reply(fail('Menciona un canal de texto.'));
				await db.updateConfig(id, { leave: { channel: channel.id, enabled: true } });
				return ctx.reply(ok(`Las despedidas saldrán en ${channel}.`));
			}
			case 'mensaje':
				if (!value) return ctx.reply(fail('Escribe el mensaje.'));
				await db.updateConfig(id, { leave: { message: value } });
				return ctx.reply(ok('Mensaje de despedida actualizado.'));
			default:
				return ctx.reply(info(fillTemplate(l.message, ctx.member)));
		}
	},
};
