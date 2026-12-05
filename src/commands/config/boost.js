const db = require('../../lib/db');
const { ok, fail, parseColor } = require('../../lib/util');

module.exports = {
	name: 'boost',
	description: 'Set up the message sent when someone boosts the server',
	usage: '<on|off|channel|message|title|description|color> [value]',
	perms: ['ManageGuild'],
	extra: 'Variables: `{user}` `{username}` `{server}` `{boosts}` · Preview it with `st test1`.',
	options: [
		{ name: 'action', type: 'string', required: true, choices: ['on', 'off', 'channel', 'message', 'title', 'description', 'color'], description: 'What to change' },
		{ name: 'value', type: 'string', rest: true, description: 'New value' },
	],
	async run(ctx) {
		const action = ctx.get('action').toLowerCase();
		const value = ctx.get('value')?.trim() ?? '';
		const id = ctx.guild.id;
		const b = (await db.getConfig(id)).boost;
		switch (action) {
			case 'on':
				if (!b.channel) return ctx.reply(fail(`Pick a channel first: \`${ctx.prefix} boost channel #channel\``));
				await db.updateConfig(id, { boost: { enabled: true } });
				return ctx.reply(ok('Boost messages **enabled**.'));
			case 'off':
				await db.updateConfig(id, { boost: { enabled: false } });
				return ctx.reply(ok('Boost messages **disabled**.'));
			case 'channel': {
				const chId = value.match(/(\d{17,20})/)?.[1];
				const channel = chId && ctx.guild.channels.cache.get(chId);
				if (!channel?.isTextBased()) return ctx.reply(fail('Mention a text channel.'));
				await db.updateConfig(id, { boost: { channel: channel.id, enabled: true } });
				return ctx.reply(ok(`Boosts will be announced in ${channel}.`));
			}
			case 'message':
			case 'title':
			case 'description':
				await db.updateConfig(id, { boost: { [action]: value || null } });
				return ctx.reply(ok(`Boost ${action} updated.`));
			case 'color': {
				const c = parseColor(value);
				if (!c) return ctx.reply(fail('Use a hex color, e.g. #F47FFF'));
				await db.updateConfig(id, { boost: { color: c } });
				return ctx.reply(ok(`Color changed to **${c}**.`));
			}
			default:
				return ctx.reply(fail('Unknown action.'));
		}
	},
};
