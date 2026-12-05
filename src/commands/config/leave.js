const db = require('../../lib/db');
const { ok, fail, info, fillTemplate } = require('../../lib/util');

module.exports = {
	name: 'leave',
	aliases: ['goodbye'],
	description: 'Set up the message sent when someone leaves',
	usage: '<on|off|channel|message|view> [value]',
	perms: ['ManageGuild'],
	extra: 'Variables: `{username}` `{server}` `{count}`',
	options: [
		{ name: 'action', type: 'string', required: true, choices: ['on', 'off', 'channel', 'message', 'view'], description: 'What to change' },
		{ name: 'value', type: 'string', rest: true, description: 'New value' },
	],
	async run(ctx) {
		const action = ctx.get('action').toLowerCase();
		const value = ctx.get('value')?.trim() ?? '';
		const id = ctx.guild.id;
		const l = (await db.getConfig(id)).leave;
		switch (action) {
			case 'on':
				if (!l.channel) return ctx.reply(fail(`Pick a channel first: \`${ctx.prefix} leave channel #channel\``));
				await db.updateConfig(id, { leave: { enabled: true } });
				return ctx.reply(ok('Leave messages **enabled**.'));
			case 'off':
				await db.updateConfig(id, { leave: { enabled: false } });
				return ctx.reply(ok('Leave messages **disabled**.'));
			case 'channel': {
				const chId = value.match(/(\d{17,20})/)?.[1];
				const channel = chId && ctx.guild.channels.cache.get(chId);
				if (!channel?.isTextBased()) return ctx.reply(fail('Mention a text channel.'));
				await db.updateConfig(id, { leave: { channel: channel.id, enabled: true } });
				return ctx.reply(ok(`Leave messages will be sent in ${channel}.`));
			}
			case 'message':
				if (!value) return ctx.reply(fail('Write the message.'));
				await db.updateConfig(id, { leave: { message: value } });
				return ctx.reply(ok('Leave message updated.'));
			default:
				return ctx.reply(info(fillTemplate(l.message, ctx.member)));
		}
	},
};
