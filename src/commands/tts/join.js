const music = require('../../lib/music');
const tts = require('../../lib/tts');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'join',
	aliases: ['ttsjoin'],
	description: 'Join your voice channel and read its text chat out loud',
	usage: '',
	extra: 'Everything members write in the voice channel chat is spoken, each in their own `st tts config` language. Stop with `st leavevc`.',
	options: [],
	async run(ctx) {
		const voice = ctx.member.voice?.channel;
		if (!voice) return ctx.reply(fail('Join a voice channel first.'));
		if (music.queues.has(ctx.guild.id)) return ctx.reply(fail('I\'m playing music. Use `st stop` first.'));
		if (!voice.joinable || !voice.speakable) return ctx.reply(fail('I can\'t join or speak in that channel.'));
		await ctx.defer();
		try {
			await tts.join(ctx.guild, voice);
		} catch (err) {
			tts.leave(ctx.guild.id);
			return ctx.reply(fail(`Couldn't join: ${err.message}`));
		}
		return ctx.reply(ok(`🔊 Joined ${voice}. I'll read what you write in its chat. Set your language with \`st tts config\`.`));
	},
};
