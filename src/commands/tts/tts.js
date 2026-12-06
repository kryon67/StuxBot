const db = require('../../lib/db');
const tts = require('../../lib/tts');
const { ok, fail } = require('../../lib/util');
const { imageFrom } = require('../../lib/image');

module.exports = {
	name: 'tts',
	aliases: ['say', 'speak'],
	description: 'Turn text into a voice message (audio file)',
	usage: '<text>   |   config <language>',
	extra: [
		'Send or reply to an image with `st say` and it reads the text in it (or describes it)',
				'`st tts hello everyone` sends an audio saying it',
		'`st tts config spanish` sets the language you speak (also `/ttsconfig`)',
		'By default it uses your Discord account language (e.g. Brazil -> Portuguese).',
		'Languages: ' + Object.values(tts.LANGS).join(', '),
	].join('\n'),
	options: [
		{ name: 'text', type: 'string', rest: true, description: 'What to say' },
		{ name: 'image', type: 'attachment', description: 'Image to read out loud' },
	],
	async run(ctx) {
		const raw = (ctx.get('text') ?? '').trim();
		// "st tts config es" -> set the language
		const m = raw.match(/^config(?:\s+(.+))?$/i);
		if (m) {
			const lang = tts.parseLang(m[1]);
			if (!lang) return ctx.reply(fail(`Pick a language: ${Object.values(tts.LANGS).join(', ')}`));
			await db.updateConfig(ctx.guild.id, { tts: { users: { [ctx.user.id]: lang } } });
			return ctx.reply(ok(`🗣️ Your TTS language is now **${tts.LANGS[lang]}**.`));
		}
		await ctx.defer();
		const config = await db.getConfig(ctx.guild.id);
		let text = tts.clean(raw).slice(0, 600);
		try {
			// No text: use an image (attached, option, or in the message replied to)
			if (!text) {
				let url = ctx.get('image')?.url ?? (ctx.message && imageFrom(ctx.message));
				let refText = '';
				if (!url && ctx.message?.reference?.messageId) {
					const ref = await ctx.message.fetchReference().catch(() => null);
					if (ref) {
						url = imageFrom(ref);
						refText = tts.clean(ref.content, ref).slice(0, 600);
					}
				}
				if (url) {
					if (!process.env.CF_API_TOKEN) return ctx.reply(fail('The AI isn\'t set up yet, so I can\'t read images.'));
					const want = config.tts?.users?.[ctx.user.id] || 'en';
					text = tts.clean(await tts.readImage(url, tts.LANGS[want] ?? 'English')).slice(0, 600);
				} else {
					text = refText;
				}
			}
			if (!text) return ctx.reply(fail('Write something to say, or send/reply to an image.'));
			const lang = tts.langFor(config, ctx.user.id, text);
			const audio = await tts.synth(text, lang);
			return ctx.reply({ content: `🗣️ ${tts.LANGS[lang] ?? lang}`, files: [{ attachment: audio, name: 'tts.mp3' }] });
		} catch (err) {
			return ctx.reply(fail(`Couldn't make the audio: ${err.message}`));
		}
	},
};
