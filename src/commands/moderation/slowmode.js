const { ok, fail, parseDuration, formatDuration } = require('../../lib/util');

module.exports = {
	name: 'slowmode',
	description: 'Pone modo lento en el canal (0 para quitarlo)',
	usage: '<tiempo|0>',
	perms: ['ManageChannels'],
	options: [{ name: 'tiempo', type: 'string', required: true, description: 'Ej. 5s, 1m, 0 para quitar' }],
	async run(ctx) {
		const t = ctx.get('tiempo');
		const ms = t === '0' || t === 'off' ? 0 : parseDuration(t);
		if (ms === null || ms > 6 * 36e5) return ctx.reply(fail('Tiempo inválido (máximo 6h).'));
		await ctx.channel.setRateLimitPerUser(Math.floor(ms / 1000), ctx.user.tag);
		return ctx.reply(ok(ms ? `Modo lento: **${formatDuration(ms)}**.` : 'Modo lento desactivado.'));
	},
};
