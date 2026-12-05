const music = require('../../lib/music');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'stop',
	aliases: ['dc', 'disconnect', 'salir'],
	description: 'Para la música, borra la cola y sale del canal',
	options: [],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q) return ctx.reply(fail('No estoy poniendo música.'));
		if (ctx.member.voice?.channelId !== q.connection.joinConfig.channelId) return ctx.reply(fail('Tienes que estar en mi canal de voz.'));
		music.destroy(ctx.guild.id);
		return ctx.reply(ok('⏹️ Música parada.'));
	},
};
