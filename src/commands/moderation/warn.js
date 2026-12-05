const db = require('../../lib/db');
const { canAct, notify } = require('../../lib/mod');
const { modLog } = require('../../lib/logs');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'warn',
	description: 'Le da una advertencia a un miembro',
	usage: '@usuario [razón]',
	perms: ['ModerateMembers'],
	options: [
		{ name: 'usuario', type: 'member', required: true, description: 'Miembro' },
		{ name: 'razon', type: 'string', rest: true, description: 'Razón' },
	],
	async run(ctx) {
		const member = ctx.get('usuario');
		const reason = ctx.get('razon') || 'Sin razón';
		const err = canAct(ctx, member, 'advertir');
		if (err) return ctx.reply(fail(err));
		await db.query('INSERT INTO warnings (guild_id, user_id, mod_id, reason) VALUES ($1,$2,$3,$4)', [ctx.guild.id, member.id, ctx.user.id, reason]);
		const { rows } = await db.query('SELECT count(*)::int AS n FROM warnings WHERE guild_id = $1 AND user_id = $2', [ctx.guild.id, member.id]);
		await notify(member.user, ctx.guild, 'warn', reason);
		modLog(ctx.guild, { action: 'Warn', extra: `Total: ${rows[0].n}`, moderator: ctx.user, reason, target: member.user });
		return ctx.reply(ok(`**${member.user.tag}** advertido (${rows[0].n} en total). Razón: ${reason}`));
	},
};
