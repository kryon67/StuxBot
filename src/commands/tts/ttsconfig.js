const db = require('../../lib/db');
const tts = require('../../lib/tts');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'ttsconfig',
	aliases: ['ttslang'],
	description: 'Choose the language you speak in TTS (st tts and st join)',
	usage: '<language>',
	options: [{
		name: 'language', type: 'string', required: true, description: 'Language',
		choices: Object.entries(tts.LANGS).map(([value, name]) => ({ name, value })),
	}],
	async run(ctx) {
		const lang = tts.parseLang(ctx.get('language'));
		if (!lang) return ctx.reply(fail(`Pick a language: ${Object.values(tts.LANGS).join(', ')}`));
		await db.updateConfig(ctx.guild.id, { tts: { users: { [ctx.user.id]: lang } } });
		return ctx.reply(ok(`🗣️ Your TTS language is now **${tts.LANGS[lang]}**.`));
	},
};
