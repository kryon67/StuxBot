const { canAct, notify } = require('../../lib/mod');
const { modLog } = require('../../lib/logs');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'softban',
	description: 'Ban and unban to delete the member\'s messages from the last day',
	usage: '@user [reason]',
	perms: ['BanMembers'],
	options: [
		{ name: 'user', type: 'member', required: true, description: 'Member' },
		{ name: 'reason', type: 'string', rest: true, description: 'Reason' },
	],
	async run(ctx) {
		const member = ctx.get('user');
		const reason = ctx.get('reason') || 'No reason';
		const err = canAct(ctx, member, 'softban');
		if (err) return ctx.reply(fail(err));
		if (!member.bannable) return ctx.reply(fail('I can\'t ban that member (my role is lower).'));
		await notify(member.user, ctx.guild, 'softban (kick + message wipe)', reason);
		await ctx.guild.members.ban(member.id, { deleteMessageSeconds: 86400, reason: `Softban by ${ctx.user.tag}: ${reason}` });
		await ctx.guild.members.unban(member.id, 'Softban');
		modLog(ctx.guild, { action: 'Softban', moderator: ctx.user, reason, target: member.user });
		return ctx.reply(ok(`**${member.user.tag}** was softbanned (messages from the last day deleted).`));
	},
};
