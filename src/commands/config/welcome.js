const db = require('../../lib/db');
const { buildWelcome } = require('../../lib/welcome');
const { embed, ok, fail, isUrl, parseColor } = require('../../lib/util');

const ACTIONS = ['on', 'off', 'canal', 'mensaje', 'titulo', 'descripcion', 'color', 'fondo', 'tarjeta', 'dm', 'test', 'ver'];

module.exports = {
	name: 'welcome',
	aliases: ['bienvenida'],
	description: 'Configura el mensaje de bienvenida con tarjeta de imagen',
	usage: '<on|off|canal|mensaje|titulo|descripcion|color|fondo|tarjeta|dm|test|ver> [valor]',
	perms: ['ManageGuild'],
	extra: [
		'`canal #general` · `mensaje Welcome {user}!` · `titulo ...` · `descripcion ...`',
		'`color #40E0D0` · `fondo <url de imagen|reset>` · `tarjeta on/off` · `dm on/off`',
		'Variables: `{user}` `{username}` `{server}` `{count}` `{count_ord}` · salto de línea: `\\n`',
	].join('\n'),
	options: [
		{ name: 'accion', type: 'string', required: true, choices: ACTIONS, description: 'Qué cambiar' },
		{ name: 'valor', type: 'string', rest: true, description: 'Nuevo valor' },
	],
	async run(ctx) {
		const action = ctx.get('accion').toLowerCase();
		const value = ctx.get('valor')?.trim() ?? '';
		const id = ctx.guild.id;
		const config = await db.getConfig(id);
		const w = config.welcome;
		const onOff = v => ['on', 'si', 'sí', 'true', '1'].includes(v.toLowerCase());

		switch (action) {
			case 'on':
				if (!w.channel) return ctx.reply(fail(`Primero elige el canal: \`${ctx.prefix} welcome canal #canal\``));
				await db.updateConfig(id, { welcome: { enabled: true } });
				return ctx.reply(ok('Bienvenidas **activadas**.'));
			case 'off':
				await db.updateConfig(id, { welcome: { enabled: false } });
				return ctx.reply(ok('Bienvenidas **desactivadas**.'));
			case 'canal': {
				const chId = value.match(/(\d{17,20})/)?.[1];
				const channel = chId && ctx.guild.channels.cache.get(chId);
				if (!channel?.isTextBased()) return ctx.reply(fail('Menciona un canal de texto, ej. #bienvenidas'));
				await db.updateConfig(id, { welcome: { channel: channel.id, enabled: true } });
				return ctx.reply(ok(`Las bienvenidas saldrán en ${channel} (activadas).`));
			}
			case 'mensaje':
			case 'titulo':
			case 'descripcion': {
				const key = { descripcion: 'description', mensaje: 'message', titulo: 'title' }[action];
				await db.updateConfig(id, { welcome: { [key]: value || null } });
				return ctx.reply(ok(value ? `${action} actualizado.` : `${action} quitado.`));
			}
			case 'color': {
				const c = parseColor(value);
				if (!c) return ctx.reply(fail('Usa un color hex, ej. #40E0D0'));
				await db.updateConfig(id, { welcome: { color: c } });
				return ctx.reply(ok(`Color cambiado a **${c}**.`));
			}
			case 'fondo': {
				if (value.toLowerCase() === 'reset' || !value) {
					await db.updateConfig(id, { welcome: { background: null } });
					return ctx.reply(ok('Fondo regresado al de Stux.'));
				}
				if (!isUrl(value)) return ctx.reply(fail('Pon el link de una imagen (https://...png/jpg).'));
				await db.updateConfig(id, { welcome: { background: value } });
				return ctx.reply(ok('Fondo de la tarjeta actualizado. Pruébalo con `test`.'));
			}
			case 'tarjeta':
				await db.updateConfig(id, { welcome: { card: onOff(value) } });
				return ctx.reply(ok(`Tarjeta de imagen **${onOff(value) ? 'activada' : 'desactivada'}**.`));
			case 'dm':
				await db.updateConfig(id, { welcome: { dm: onOff(value) } });
				return ctx.reply(ok(`Mensaje por DM **${onOff(value) ? 'activado' : 'desactivado'}**.`));
			case 'test': {
				await ctx.defer();
				const payload = await buildWelcome(ctx.member, (await db.getConfig(id)).welcome);
				return ctx.reply(payload);
			}
			case 'ver':
			default: {
				const e = embed()
					.setTitle('Configuración de bienvenida')
					.addFields(
						{ inline: true, name: 'Estado', value: w.enabled ? '✅ Activado' : '❌ Desactivado' },
						{ inline: true, name: 'Canal', value: w.channel ? `<#${w.channel}>` : '—' },
						{ inline: true, name: 'Color', value: w.color },
						{ inline: true, name: 'Tarjeta', value: w.card ? 'Sí' : 'No' },
						{ inline: true, name: 'DM', value: w.dm ? 'Sí' : 'No' },
						{ inline: true, name: 'Fondo', value: w.background ? '[imagen](' + w.background + ')' : 'Stux' },
						{ name: 'Mensaje', value: w.message || '—' },
						{ name: 'Título', value: w.title || '—' },
						{ name: 'Descripción', value: (w.description || '—').slice(0, 1000) },
					);
				return ctx.reply({ embeds: [e] });
			}
		}
	},
};
