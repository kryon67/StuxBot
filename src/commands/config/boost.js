const db = require('../../lib/db');
const { buildBoost } = require('../../lib/welcome');
const { ok, fail, parseColor } = require('../../lib/util');

module.exports = {
	name: 'boost',
	description: 'Configura el mensaje cuando alguien boostea el servidor',
	usage: '<on|off|canal|mensaje|titulo|descripcion|color|test> [valor]',
	perms: ['ManageGuild'],
	extra: 'Variables: `{user}` `{username}` `{server}` `{boosts}`',
	options: [
		{ name: 'accion', type: 'string', required: true, choices: ['on', 'off', 'canal', 'mensaje', 'titulo', 'descripcion', 'color', 'test'], description: 'Qué cambiar' },
		{ name: 'valor', type: 'string', rest: true, description: 'Nuevo valor' },
	],
	async run(ctx) {
		const action = ctx.get('accion').toLowerCase();
		const value = ctx.get('valor')?.trim() ?? '';
		const id = ctx.guild.id;
		const b = (await db.getConfig(id)).boost;
		switch (action) {
			case 'on':
				if (!b.channel) return ctx.reply(fail(`Primero elige el canal: \`${ctx.prefix} boost canal #canal\``));
				await db.updateConfig(id, { boost: { enabled: true } });
				return ctx.reply(ok('Mensajes de boost **activados**.'));
			case 'off':
				await db.updateConfig(id, { boost: { enabled: false } });
				return ctx.reply(ok('Mensajes de boost **desactivados**.'));
			case 'canal': {
				const chId = value.match(/(\d{17,20})/)?.[1];
				const channel = chId && ctx.guild.channels.cache.get(chId);
				if (!channel?.isTextBased()) return ctx.reply(fail('Menciona un canal de texto.'));
				await db.updateConfig(id, { boost: { channel: channel.id, enabled: true } });
				return ctx.reply(ok(`Los boosts se anunciarán en ${channel}.`));
			}
			case 'mensaje':
			case 'titulo':
			case 'descripcion': {
				const key = { descripcion: 'description', mensaje: 'message', titulo: 'title' }[action];
				await db.updateConfig(id, { boost: { [key]: value || null } });
				return ctx.reply(ok(`${action} actualizado.`));
			}
			case 'color': {
				const c = parseColor(value);
				if (!c) return ctx.reply(fail('Usa un color hex, ej. #F47FFF'));
				await db.updateConfig(id, { boost: { color: c } });
				return ctx.reply(ok(`Color cambiado a **${c}**.`));
			}
			default: {
				await ctx.defer();
				return ctx.reply(await buildBoost(ctx.member, b));
			}
		}
	},
};
