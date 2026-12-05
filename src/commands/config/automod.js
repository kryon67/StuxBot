const db = require('../../lib/db');
const { embed, ok, fail } = require('../../lib/util');

const TOGGLES = {
	antiinvite: 'antiInvite',
	antilink: 'antiLink',
	antimention: 'antiMention',
	antispam: 'antiSpam',
};

module.exports = {
	name: 'automod',
	description: 'Auto moderación: invites, links, spam, menciones y palabras prohibidas',
	usage: '<on|off|antiinvite|antilink|antispam|antimention|addword|delword|ver> [valor]',
	perms: ['ManageGuild'],
	extra: [
		'`on` / `off` prende o apaga todo',
		'`antiinvite on` · `antilink on` · `antispam on` · `antimention 5`',
		'`addword palabra` · `delword palabra` · `ver`',
		'El staff (Gestionar mensajes) nunca es filtrado.',
	].join('\n'),
	options: [
		{ name: 'accion', type: 'string', required: true, choices: ['on', 'off', 'antiinvite', 'antilink', 'antispam', 'antimention', 'addword', 'delword', 'ver'], description: 'Qué cambiar' },
		{ name: 'valor', type: 'string', rest: true, description: 'on/off, número o palabra' },
	],
	async run(ctx) {
		const action = ctx.get('accion').toLowerCase();
		const value = (ctx.get('valor') ?? '').trim();
		const id = ctx.guild.id;
		const am = (await db.getConfig(id)).automod;
		const onOff = v => !['off', 'no', 'false', '0'].includes(v.toLowerCase());

		if (action === 'on' || action === 'off') {
			await db.updateConfig(id, { automod: { enabled: action === 'on' } });
			return ctx.reply(ok(`Automod **${action === 'on' ? 'activado' : 'desactivado'}**.`));
		}
		if (TOGGLES[action]) {
			const patch = { [TOGGLES[action]]: onOff(value || 'on'), enabled: true };
			if (action === 'antimention' && /^\d+$/.test(value)) {
				patch.antiMention = true;
				patch.maxMentions = Math.max(2, parseInt(value, 10));
			}
			await db.updateConfig(id, { automod: patch });
			return ctx.reply(ok(`**${action}** ${patch[TOGGLES[action]] ? 'activado' : 'desactivado'}.`));
		}
		if (action === 'addword' || action === 'delword') {
			if (!value) return ctx.reply(fail('Escribe la palabra.'));
			const words = new Set(am.badWords);
			const w = value.toLowerCase();
			if (action === 'addword') words.add(w);
			else words.delete(w);
			await db.updateConfig(id, { automod: { badWords: [...words], enabled: true } });
			if (ctx.message) await ctx.message.delete().catch(() => {});
			return ctx.reply(ok(`Palabra ${action === 'addword' ? 'agregada' : 'quitada'}. Total: ${words.size}.`));
		}
		const yes = v => (v ? '✅' : '❌');
		const e = embed().setTitle('Automod').setDescription([
			`Estado: ${yes(am.enabled)}`,
			`Anti invites: ${yes(am.antiInvite)}`,
			`Anti links: ${yes(am.antiLink)}`,
			`Anti spam: ${yes(am.antiSpam)}`,
			`Anti menciones: ${yes(am.antiMention)} (máx ${am.maxMentions})`,
			`Palabras prohibidas: ${am.badWords.length}`,
		].join('\n'));
		return ctx.reply({ embeds: [e] }, { ephemeral: true });
	},
};
