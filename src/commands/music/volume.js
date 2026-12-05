const music = require('../../lib/music');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'volume',
	aliases: ['vol', 'v'],
	description: 'Change the volume (1-150), applies from the next song',
	usage: '<1-150>',
	options: [{ name: 'volume', type: 'integer', required: true, min: 1, max: 150, description: '1 to 150' }],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q) return ctx.reply(fail('I\'m not playing music.'));
		const v = ctx.get('volume');
		if (!v || v < 1 || v > 150) return ctx.reply(fail('Volume goes from 1 to 150.'));
		q.volume = v;
		return ctx.reply(ok(`🔊 Volume: **${v}%** (from the next song).`));
	},
};
