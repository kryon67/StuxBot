const music = require('../../lib/music');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'skip',
	aliases: ['s', 'next'],
	description: 'Skip to the next song',
	options: [],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q?.current) return ctx.reply(fail('Nothing is playing.'));
		if (ctx.member.voice?.channelId !== q.connection.joinConfig.channelId) return ctx.reply(fail('You need to be in my voice channel.'));
		if (q.loop === 'track') q.loop = 'off';
		q.player.stop(); // Idle -> next song
		return ctx.reply(ok('⏭️ Skipped.'));
	},
};
