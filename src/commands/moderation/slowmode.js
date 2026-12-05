const { ok, fail, parseDuration, formatDuration } = require('../../lib/util');

module.exports = {
	name: 'slowmode',
	description: 'Set slowmode in this channel (0 to turn it off)',
	usage: '<duration|0>',
	perms: ['ManageChannels'],
	options: [{ name: 'duration', type: 'string', required: true, description: 'e.g. 5s, 1m, 0 to turn off' }],
	async run(ctx) {
		const t = ctx.get('duration');
		const ms = t === '0' || t === 'off' ? 0 : parseDuration(t);
		if (ms === null || ms > 6 * 36e5) return ctx.reply(fail('Invalid duration (max 6h).'));
		await ctx.channel.setRateLimitPerUser(Math.floor(ms / 1000), ctx.user.tag);
		return ctx.reply(ok(ms ? `Slowmode: **${formatDuration(ms)}**.` : 'Slowmode turned off.'));
	},
};
