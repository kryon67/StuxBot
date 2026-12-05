const music = require('../../lib/music');
const { embed, fail } = require('../../lib/util');

module.exports = {
	name: 'queue',
	aliases: ['q', 'cola'],
	description: 'Muestra la cola de canciones',
	options: [],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q?.current) return ctx.reply(fail('La cola está vacía.'));
		const list = q.tracks.slice(0, 15).map((t, i) => `**${i + 1}.** ${t.title}`).join('\n');
		const e = embed()
			.setTitle('🎶 Cola')
			.setDescription(`**Sonando:** ${q.current.title}\n\n${list || 'No hay más canciones.'}${q.tracks.length > 15 ? `\n...y ${q.tracks.length - 15} más` : ''}`)
			.addFields({ inline: true, name: 'Loop', value: q.loop }, { inline: true, name: 'Volumen', value: `${q.volume}%` });
		return ctx.reply({ embeds: [e] });
	},
};
