const { canAct, notify } = require('../../lib/mod');
const { modLog } = require('../../lib/logs');
const { ok, fail, parseDuration, formatDuration } = require('../../lib/util');

module.exports = {
	name: 'timeout',
	aliases: ['mute'],
	description: 'Timeout a member for a while (e.g. 10m, 1h, 1d)',
	usage: '@user <duration> [reason]',
	perms: ['ModerateMembers'],
	options: [
		{ name: 'user', type: 'member', required: true, description: 'Member' },
		{ name: 'duration', type: 'duration', required: true, description: 'Duration: 10m, 1h, 1d (max 28d)' },
		{ name: 'reason', type: 'string', rest: true, description: 'Reason' },
	],
	async run(ctx) {
		const member = ctx.get('user');
		const ms = parseDuration(ctx.get('duration'));
		const reason = ctx.get('reason') || 'No reason';
		if (!ms || ms > 28 * 864e5) return ctx.reply(fail('Invalid duration. Use something like 10m, 2h, 1d or 2w (the maximum is 28 days, so months and years are not allowed).'));
		const err = canAct(ctx, member, 'timeout');
		if (err) return ctx.reply(fail(err));
		if (!member.moderatable) return ctx.reply(fail('I can\'t timeout that member.'));
		await member.timeout(ms, `${ctx.user.tag}: ${reason}`);
		await notify(member.user, ctx.guild, `timeout of ${formatDuration(ms)}`, reason);
		modLog(ctx.guild, { action: 'Timeout', extra: formatDuration(ms), moderator: ctx.user, reason, target: member.user });
		return ctx.reply(ok(`**${member.user.tag}** timed out for **${formatDuration(ms)}**.`));
	},
};
