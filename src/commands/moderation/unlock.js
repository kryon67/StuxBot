const { ok } = require('../../lib/util');

module.exports = {
	name: 'unlock',
	description: 'Unlock the channel',
	usage: '[#channel]',
	perms: ['ManageChannels'],
	options: [{ name: 'channel', type: 'channel', description: 'Channel (default: this one)' }],
	async run(ctx) {
		const channel = ctx.get('channel') || ctx.channel;
		await channel.permissionOverwrites.edit(ctx.guild.roles.everyone, { SendMessages: null }, { reason: `Unlock by ${ctx.user.tag}` });
		return ctx.reply(ok(`🔓 ${channel} unlocked.`));
	},
};
