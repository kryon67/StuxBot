const { ok } = require('../../lib/util');

module.exports = {
	name: 'lock',
	description: 'Lock the channel so nobody can talk',
	usage: '[#channel]',
	perms: ['ManageChannels'],
	options: [{ name: 'channel', type: 'channel', description: 'Channel (default: this one)' }],
	async run(ctx) {
		const channel = ctx.get('channel') || ctx.channel;
		await channel.permissionOverwrites.edit(ctx.guild.roles.everyone, { SendMessages: false }, { reason: `Lock by ${ctx.user.tag}` });
		return ctx.reply(ok(`🔒 ${channel} locked.`));
	},
};
