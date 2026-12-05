const music = require('../../lib/music');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'resume',
	aliases: ['unpause'],
	description: 'Sigue con la música',
	options: [],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q?.current) return ctx.reply(fail('No hay nada sonando.'));
		q.player.unpause();
		return ctx.reply(ok('▶️ Reanudado.'));
	},
};
