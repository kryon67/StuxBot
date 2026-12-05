const music = require('../../lib/music');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'loop',
	aliases: ['repeat'],
	description: 'Repeat: off, track or queue',
	usage: '<off|track|queue>',
	options: [{ name: 'mode', type: 'string', required: true, choices: ['off', 'track', 'queue'], description: 'Loop mode' }],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q) return ctx.reply(fail('I\'m not playing music.'));
		const mode = ctx.get('mode');
		q.loop = mode;
		return ctx.reply(ok(`🔁 Loop: **${mode}**.`));
	},
};
