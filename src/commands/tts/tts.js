const db = require('../../lib/db');
const tts = require('../../lib/tts');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'tts',
	aliases: ['say', 'speak'],
	description: 'Turn text into a voice message (audio file)',
	usage: '<text>   |   config <language>',
	extra: [
		'`st tts hello everyone` sends an audio saying it',
		'`st tts config spanish` sets the language you speak (also `/ttsconfig`)',
		'By default it uses your Discord account language (e.g. Brazil -> Portuguese).',
		'Languages: ' + Object.values(tts.LANGS).join(', '),
	].join('\n'),
	options: [{ name: 'text', type: 'string', required: true, rest: true, description: 'What to say' }],
	async run(ctx) {
		const raw = ctx.get('text').trim();
		// "st tts config es" -> set the language
		const m = raw.match(/^config(?:\s+(.+))?$/i);
		if (m) {
			const lang = tts.parseLang(m[1]);
			if (!lang) return ctx.reply(fail(`Pick a language: ${Object.values(tts.LANGS).join(', ')}`));
			await db.updateConfig(ctx.guild.id, { tts: { users: { [ctx.user.id]: lang } } });
			return ctx.reply(ok(`🗣️ Your TTS language is now **${tts.LANGS[lang]}**.`));
		}
		const text = tts.clean(raw).slice(0, 600);
		if (!text) return ctx.reply(fail('Write something to say.'));
		await ctx.defer();
		const config = await db.getConfig(ctx.guild.id);
		const lang = tts.langFor(config, ctx.user.id, text);
		try {
			const audio = await tts.synth(text, lang);
			return ctx.reply({ content: `🗣️ ${tts.LANGS[lang] ?? lang}`, files: [{ attachment: audio, name: 'tts.mp3' }] });
		} catch (err) {
			return ctx.reply(fail(`Couldn't make the audio: ${err.message}`));
		}
	},
};
