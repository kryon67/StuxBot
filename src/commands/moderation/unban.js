const { modLog } = require('../../lib/logs');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'unban',
	description: 'Unban a user by ID',
	usage: '<id> [reason]',
	perms: ['BanMembers'],
	options: [
		{ name: 'id', type: 'string', required: true, description: 'User ID' },
		{ name: 'reason', type: 'string', rest: true, description: 'Reason' },
	],
	async run(ctx) {
		const id = (ctx.get('id') || '').replace(/\D/g, '');
		const reason = ctx.get('reason') || 'No reason';
		const ban = await ctx.guild.bans.fetch(id).catch(() => null);
		if (!ban) return ctx.reply(fail('That user is not banned.'));
		await ctx.guild.members.unban(id, `${ctx.user.tag}: ${reason}`);
		modLog(ctx.guild, { action: 'Unban', moderator: ctx.user, reason, target: ban.user });
		return ctx.reply(ok(`**${ban.user.tag}** was unbanned.`));
	},
};
