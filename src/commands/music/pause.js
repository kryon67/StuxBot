const music = require('../../lib/music');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'pause',
	description: 'Pausa la música',
	options: [],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q?.current) return ctx.reply(fail('No hay nada sonando.'));
		q.player.pause();
		return ctx.reply(ok('⏸️ Pausado.'));
	},
};
