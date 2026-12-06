const tts = require('../../lib/tts');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'leavevc',
	aliases: ['ttsleave', 'unjoin'],
	description: 'Make the bot leave the voice channel (TTS)',
	options: [],
	async run(ctx) {
		if (!tts.leave(ctx.guild.id)) return ctx.reply(fail('I\'m not reading any voice chat.'));
		return ctx.reply(ok('👋 Left the voice channel.'));
	},
};
