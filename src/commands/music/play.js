const music = require('../../lib/music');
const { embed, fail, formatDuration } = require('../../lib/util');

module.exports = {
	name: 'play',
	aliases: ['p'],
	description: 'Pone una canción (nombre o link de YouTube/SoundCloud)',
	usage: '<canción o link>',
	options: [{ name: 'cancion', type: 'string', required: true, rest: true, description: 'Nombre o link' }],
	async run(ctx) {
		const voice = ctx.member.voice?.channel;
		if (!voice) return ctx.reply(fail('Métete a un canal de voz primero.'));
		const me = ctx.guild.members.me;
		if (me.voice.channel && me.voice.channel.id !== voice.id) return ctx.reply(fail(`Ya estoy en ${me.voice.channel}.`));
		if (!voice.joinable || !voice.speakable) return ctx.reply(fail('No tengo permiso para entrar o hablar en ese canal.'));

		await ctx.defer();
		let track;
		try {
			track = await music.resolve(ctx.get('cancion'));
		} catch (err) {
			return ctx.reply(fail(`No pude encontrar esa canción: ${err.message}`));
		}
		track.requestedBy = ctx.user.id;

		const q = await music.getQueue(ctx, voice);
		q.textChannel = ctx.channel;
		q.tracks.push(track);
		if (!q.current) {
			await music.playNext(q);
			return ctx.reply({ embeds: [embed().setDescription(`▶️ Poniendo **${track.title}**`)] });
		}
		return ctx.reply({
			embeds: [embed().setDescription(`➕ En cola (#${q.tracks.length}): **${track.title}** ${track.duration ? `\`${formatDuration(track.duration * 1000)}\`` : ''}`)],
		});
	},
};
