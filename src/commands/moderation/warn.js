const db = require('../../lib/db');
const { canAct, notify } = require('../../lib/mod');
const { modLog } = require('../../lib/logs');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'warn',
	description: 'Warn a member',
	usage: '@user [reason]',
	perms: ['ModerateMembers'],
	options: [
		{ name: 'user', type: 'member', required: true, description: 'Member' },
		{ name: 'reason', type: 'string', rest: true, description: 'Reason' },
	],
	async run(ctx) {
		const member = ctx.get('user');
		const reason = ctx.get('reason') || 'No reason';
		const err = canAct(ctx, member, 'warn');
		if (err) return ctx.reply(fail(err));
		await db.query('INSERT INTO warnings (guild_id, user_id, mod_id, reason) VALUES ($1,$2,$3,$4)', [ctx.guild.id, member.id, ctx.user.id, reason]);
		const { rows } = await db.query('SELECT count(*)::int AS n FROM warnings WHERE guild_id = $1 AND user_id = $2', [ctx.guild.id, member.id]);
		await notify(member.user, ctx.guild, 'warning', reason);
		modLog(ctx.guild, { action: 'Warn', extra: `Total: ${rows[0].n}`, moderator: ctx.user, reason, target: member.user });
		return ctx.reply(ok(`**${member.user.tag}** was warned (${rows[0].n} total). Reason: ${reason}`));
	},
};
