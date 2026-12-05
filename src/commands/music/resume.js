const music = require('../../lib/music');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'resume',
	aliases: ['unpause'],
	description: 'Resume the music',
	options: [],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q?.current) return ctx.reply(fail('Nothing is playing.'));
		q.player.unpause();
		return ctx.reply(ok('▶️ Resumed.'));
	},
};
