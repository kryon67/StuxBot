const music = require('../../lib/music');
const { embed, fail } = require('../../lib/util');

module.exports = {
	name: 'queue',
	aliases: ['q'],
	description: 'Show the song queue',
	options: [],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q?.current) return ctx.reply(fail('The queue is empty.'));
		const list = q.tracks.slice(0, 15).map((t, i) => `**${i + 1}.** ${t.title}`).join('\n');
		const e = embed()
			.setTitle('🎶 Queue')
			.setDescription(`**Now playing:** ${q.current.title}\n\n${list || 'No more songs.'}${q.tracks.length > 15 ? `\n...and ${q.tracks.length - 15} more` : ''}`)
			.addFields({ inline: true, name: 'Loop', value: q.loop }, { inline: true, name: 'Volume', value: `${q.volume}%` });
		return ctx.reply({ embeds: [e] });
	},
};
