const music = require('../../lib/music');
const { fail } = require('../../lib/util');

module.exports = {
	name: 'nowplaying',
	aliases: ['np'],
	description: 'Muestra la canción que está sonando',
	options: [],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q?.current) return ctx.reply(fail('No hay nada sonando.'));
		return ctx.reply({ embeds: [music.nowPlayingEmbed(q.current)] });
	},
};
