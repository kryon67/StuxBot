const music = require('../../lib/music');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'loop',
	aliases: ['repeat'],
	description: 'Repite: off, cancion o cola',
	usage: '<off|cancion|cola>',
	options: [{ name: 'modo', type: 'string', required: true, choices: ['off', 'cancion', 'cola'], description: 'Modo de repetición' }],
	async run(ctx) {
		const q = music.queues.get(ctx.guild.id);
		if (!q) return ctx.reply(fail('No estoy poniendo música.'));
		const mode = { cancion: 'track', cola: 'queue', off: 'off' }[ctx.get('modo')];
		q.loop = mode;
		return ctx.reply(ok(`🔁 Loop: **${ctx.get('modo')}**.`));
	},
};
