const music = require('../../lib/music');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'shuffle',
	description: 'Revuelve la cola',
	options: [],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q?.tracks.length) return ctx.reply(fail('No hay canciones en la cola.'));
		for (let i = q.tracks.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[q.tracks[i], q.tracks[j]] = [q.tracks[j], q.tracks[i]];
		}
		return ctx.reply(ok('🔀 Cola revuelta.'));
	},
};
