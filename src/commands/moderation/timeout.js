const { canAct, notify } = require('../../lib/mod');
const { modLog } = require('../../lib/logs');
const { ok, fail, parseDuration, formatDuration } = require('../../lib/util');

module.exports = {
	name: 'timeout',
	aliases: ['mute'],
	description: 'Silencia a un miembro por un tiempo (ej. 10m, 1h, 1d)',
	usage: '@usuario <tiempo> [razón]',
	perms: ['ModerateMembers'],
	options: [
		{ name: 'usuario', type: 'member', required: true, description: 'Miembro' },
		{ name: 'tiempo', type: 'duration', required: true, description: 'Duración: 10m, 1h, 1d (máx 28d)' },
		{ name: 'razon', type: 'string', rest: true, description: 'Razón' },
	],
	async run(ctx) {
		const member = ctx.get('usuario');
		const ms = parseDuration(ctx.get('tiempo'));
		const reason = ctx.get('razon') || 'Sin razón';
		if (!ms || ms > 28 * 864e5) return ctx.reply(fail('Tiempo inválido. Usa algo como 10m, 2h o 1d (máximo 28d).'));
		const err = canAct(ctx, member, 'silenciar');
		if (err) return ctx.reply(fail(err));
		if (!member.moderatable) return ctx.reply(fail('No puedo silenciar a esa persona.'));
		await member.timeout(ms, `${ctx.user.tag}: ${reason}`);
		await notify(member.user, ctx.guild, `timeout de ${formatDuration(ms)}`, reason);
		modLog(ctx.guild, { action: 'Timeout', extra: formatDuration(ms), moderator: ctx.user, reason, target: member.user });
		return ctx.reply(ok(`**${member.user.tag}** silenciado por **${formatDuration(ms)}**.`));
	},
};
