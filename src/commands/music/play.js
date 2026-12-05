const music = require('../../lib/music');
const { embed, fail, formatDuration } = require('../../lib/util');

module.exports = {
	name: 'play',
	aliases: ['p'],
	description: 'Play a song (name or YouTube/SoundCloud link)',
	usage: '<song or link>',
	options: [{ name: 'song', type: 'string', required: true, rest: true, description: 'Name or link' }],
	async run(ctx) {
		const voice = ctx.member.voice?.channel;
		if (!voice) return ctx.reply(fail('Join a voice channel first.'));
		const me = ctx.guild.members.me;
		if (me.voice.channel && me.voice.channel.id !== voice.id) return ctx.reply(fail(`I'm already in ${me.voice.channel}.`));
		if (!voice.joinable || !voice.speakable) return ctx.reply(fail('I can\'t join or speak in that channel.'));

		await ctx.defer();
		let track;
		try {
			track = await music.resolve(ctx.get('song'));
		} catch (err) {
			return ctx.reply(fail(`Couldn't find that song: ${err.message}`));
		}
		track.requestedBy = ctx.user.id;

		const q = await music.getQueue(ctx, voice);
		q.textChannel = ctx.channel;
		q.tracks.push(track);
		if (!q.current) {
			await music.playNext(q);
			return ctx.reply({ embeds: [embed().setDescription(`▶️ Playing **${track.title}**`)] });
		}
		return ctx.reply({
			embeds: [embed().setDescription(`➕ Queued (#${q.tracks.length}): **${track.title}** ${track.duration ? `\`${formatDuration(track.duration * 1000)}\`` : ''}`)],
		});
	},
};
