const music = require('../../lib/music');
const { fail } = require('../../lib/util');

module.exports = {
	name: 'nowplaying',
	aliases: ['np'],
	description: 'Show the song playing now',
	options: [],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q?.current) return ctx.reply(fail('Nothing is playing.'));
		return ctx.reply({ embeds: [music.nowPlayingEmbed(q.current)] });
	},
};
