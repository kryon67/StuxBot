const giveaways = require('../../lib/giveaways');
const { ok, fail, parseDuration, formatDuration } = require('../../lib/util');

module.exports = {
	name: 'giveaway',
	aliases: ['gstart', 'sorteo'],
	description: 'Empieza un giveaway: tiempo, ganadores y premio',
	usage: '<tiempo> <ganadores> <premio>   ej. 1h 1 Nitro',
	perms: ['ManageGuild'],
	options: [
		{ name: 'tiempo', type: 'duration', required: true, description: 'Duración: 30m, 1h, 2d' },
		{ name: 'ganadores', type: 'integer', required: true, min: 1, max: 20, description: 'Cuántos ganadores' },
		{ name: 'premio', type: 'string', required: true, rest: true, description: 'Qué se gana' },
		{ name: 'canal', type: 'channel', description: 'Canal (por defecto este)' },
	],
	async run(ctx) {
		const ms = parseDuration(ctx.get('tiempo'));
		const winners = ctx.get('ganadores');
		const prize = ctx.get('premio').slice(0, 200);
		if (!ms || ms < 10e3 || ms > 30 * 864e5) return ctx.reply(fail('Tiempo inválido (de 10s a 30d).'));
		if (!winners || winners < 1 || winners > 20) return ctx.reply(fail('Ganadores: de 1 a 20.'));
		const channel = ctx.get('canal') || ctx.channel;
		const msg = await giveaways.create(channel, { durationMs: ms, host: ctx.user, prize, winners });
		if (ctx.message) await ctx.message.delete().catch(() => {});
		return ctx.reply(ok(`Giveaway de **${prize}** empezado en ${channel} (${formatDuration(ms)}). ID: \`${msg.id}\``), { ephemeral: true });
	},
};
