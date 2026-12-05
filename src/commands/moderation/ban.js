const { canAct, notify } = require('../../lib/mod');
const { modLog } = require('../../lib/logs');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'ban',
	description: 'Ban a user from the server',
	usage: '@user [reason]',
	perms: ['BanMembers'],
	options: [
		{ name: 'user', type: 'user', required: true, description: 'User to ban' },
		{ name: 'reason', type: 'string', rest: true, description: 'Reason for the ban' },
	],
	async run(ctx) {
		const user = ctx.get('user');
		const reason = ctx.get('reason') || 'No reason';
		const member = await ctx.guild.members.fetch(user.id).catch(() => null);
		if (member) {
			const err = canAct(ctx, member, 'ban');
			if (err) return ctx.reply(fail(err));
			if (!member.bannable) return ctx.reply(fail('I can\'t ban that member (my role is lower).'));
			await notify(user, ctx.guild, 'ban', reason);
		}
		await ctx.guild.members.ban(user.id, { deleteMessageSeconds: 0, reason: `${ctx.user.tag}: ${reason}` });
		modLog(ctx.guild, { action: 'Ban', moderator: ctx.user, reason, target: user });
		return ctx.reply(ok(`**${user.tag}** was banned. Reason: ${reason}`));
	},
};
