const music = require('../../lib/music');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'stop',
	aliases: ['dc', 'disconnect'],
	description: 'Stop the music, clear the queue and leave',
	options: [],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q) return ctx.reply(fail('I\'m not playing music.'));
		if (ctx.member.voice?.channelId !== q.connection.joinConfig.channelId) return ctx.reply(fail('You need to be in my voice channel.'));
		music.destroy(ctx.guild.id);
		return ctx.reply(ok('⏹️ Music stopped.'));
	},
};
