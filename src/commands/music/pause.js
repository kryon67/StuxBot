const music = require('../../lib/music');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'pause',
	description: 'Pause the music',
	options: [],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q?.current) return ctx.reply(fail('Nothing is playing.'));
		q.player.pause();
		return ctx.reply(ok('⏸️ Paused.'));
	},
};
