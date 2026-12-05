const db = require('../../lib/db');
const { ok } = require('../../lib/util');

module.exports = {
	name: 'logs',
	description: 'Channel for logs: bans, kicks, deleted and edited messages (empty = off)',
	usage: '[#channel]',
	perms: ['ManageGuild'],
	options: [{ name: 'channel', type: 'channel', description: 'Log channel' }],
	async run(ctx) {
		const channel = ctx.get('channel');
		await db.updateConfig(ctx.guild.id, { logs: { channel: channel?.id ?? null } });
		return ctx.reply(ok(channel ? `Logs will be sent to ${channel}.` : 'Logs disabled.'));
	},
};
