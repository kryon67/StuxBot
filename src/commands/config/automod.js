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
	description: 'Auto moderation: invites, links, spam, mass mentions and banned words',
	usage: '<on|off|antiinvite|antilink|antispam|antimention|addword|delword|view> [value]',
	perms: ['ManageGuild'],
	extra: [
		'`on` / `off` turns everything on or off',
		'`antiinvite on` · `antilink on` · `antispam on` · `antimention 5`',
		'`addword word` · `delword word` · `view`',
		'Staff (Manage Messages) are never filtered.',
	].join('\n'),
	options: [
		{ name: 'action', type: 'string', required: true, choices: ['on', 'off', 'antiinvite', 'antilink', 'antispam', 'antimention', 'addword', 'delword', 'view'], description: 'What to change' },
		{ name: 'value', type: 'string', rest: true, description: 'on/off, a number or a word' },
	],
	async run(ctx) {
		const action = ctx.get('action').toLowerCase();
		const value = (ctx.get('value') ?? '').trim();
		const id = ctx.guild.id;
		const am = (await db.getConfig(id)).automod;
		const onOff = v => !['off', 'no', 'false', '0'].includes(v.toLowerCase());

		if (action === 'on' || action === 'off') {
			await db.updateConfig(id, { automod: { enabled: action === 'on' } });
			return ctx.reply(ok(`Automod **${action === 'on' ? 'enabled' : 'disabled'}**.`));
		}
		if (TOGGLES[action]) {
			const patch = { [TOGGLES[action]]: onOff(value || 'on'), enabled: true };
			if (action === 'antimention' && /^\d+$/.test(value)) {
				patch.antiMention = true;
				patch.maxMentions = Math.max(2, parseInt(value, 10));
			}
			await db.updateConfig(id, { automod: patch });
			return ctx.reply(ok(`**${action}** ${patch[TOGGLES[action]] ? 'enabled' : 'disabled'}.`));
		}
		if (action === 'addword' || action === 'delword') {
			if (!value) return ctx.reply(fail('Write the word.'));
			const words = new Set(am.badWords);
			const w = value.toLowerCase();
			if (action === 'addword') words.add(w);
			else words.delete(w);
			await db.updateConfig(id, { automod: { badWords: [...words], enabled: true } });
			if (ctx.message) await ctx.message.delete().catch(() => {});
			return ctx.reply(ok(`Word ${action === 'addword' ? 'added' : 'removed'}. Total: ${words.size}.`));
		}
		const yes = v => (v ? '✅' : '❌');
		const e = embed().setTitle('Automod').setDescription([
			`Status: ${yes(am.enabled)}`,
			`Anti invites: ${yes(am.antiInvite)}`,
			`Anti links: ${yes(am.antiLink)}`,
			`Anti spam: ${yes(am.antiSpam)}`,
			`Anti mentions: ${yes(am.antiMention)} (max ${am.maxMentions})`,
			`Banned words: ${am.badWords.length}`,
		].join('\n'));
		return ctx.reply({ embeds: [e] }, { ephemeral: true });
	},
};
