const { canAct, notify } = require('../../lib/mod');
const { modLog } = require('../../lib/logs');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'kick',
	description: 'Kick a member from the server',
	usage: '@user [reason]',
	perms: ['KickMembers'],
	options: [
		{ name: 'user', type: 'member', required: true, description: 'Member to kick' },
		{ name: 'reason', type: 'string', rest: true, description: 'Reason' },
	],
	async run(ctx) {
		const member = ctx.get('user');
		const reason = ctx.get('reason') || 'No reason';
		const err = canAct(ctx, member, 'kick');
		if (err) return ctx.reply(fail(err));
		if (!member.kickable) return ctx.reply(fail('I can\'t kick that member (my role is lower).'));
		await notify(member.user, ctx.guild, 'kick', reason);
		await member.kick(`${ctx.user.tag}: ${reason}`);
		modLog(ctx.guild, { action: 'Kick', moderator: ctx.user, reason, target: member.user });
		return ctx.reply(ok(`**${member.user.tag}** was kicked. Reason: ${reason}`));
	},
};
