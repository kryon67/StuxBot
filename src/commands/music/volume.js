const music = require('../../lib/music');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'volume',
	aliases: ['vol', 'v'],
	description: 'Cambia el volumen (1-150), se aplica desde la siguiente canción',
	usage: '<1-150>',
	options: [{ name: 'volumen', type: 'integer', required: true, min: 1, max: 150, description: '1 a 150' }],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q) return ctx.reply(fail('No estoy poniendo música.'));
		const v = ctx.get('volumen');
		if (!v || v < 1 || v > 150) return ctx.reply(fail('El volumen va de 1 a 150.'));
		q.volume = v;
		return ctx.reply(ok(`🔊 Volumen: **${v}%** (desde la siguiente canción).`));
	},
};
