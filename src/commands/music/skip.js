const music = require('../../lib/music');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'skip',
	aliases: ['s', 'next'],
	description: 'Salta a la siguiente canción',
	options: [],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q?.current) return ctx.reply(fail('No hay nada sonando.'));
		if (ctx.member.voice?.channelId !== q.connection.joinConfig.channelId) return ctx.reply(fail('Tienes que estar en mi canal de voz.'));
		if (q.loop === 'track') q.loop = 'off';
		q.player.stop(); // Idle -> next song
		return ctx.reply(ok('⏭️ Saltada.'));
	},
};
