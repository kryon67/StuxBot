const db = require('../../lib/db');
const { embed, ok, fail, isUrl, parseColor } = require('../../lib/util');

const ACTIONS = ['on', 'off', 'channel', 'message', 'title', 'description', 'color', 'background', 'card', 'dm', 'view'];

module.exports = {
	name: 'welcome',
	aliases: ['welcomer'],
	description: 'Set up the welcome message with an image card',
	usage: '<on|off|channel|message|title|description|color|background|card|dm|view> [value]',
	perms: ['ManageGuild'],
	extra: [
		'`channel #general` · `message Welcome {user}!` · `title ...` · `description ...`',
		'`color #40E0D0` · `background <image link|reset>` · `card on/off` · `dm on/off`',
		'Variables: `{user}` `{username}` `{server}` `{count}` `{count_ord}` · new line: `\\n`',
		'Preview it with `st test`.',
	].join('\n'),
	options: [
		{ name: 'action', type: 'string', required: true, choices: ACTIONS, description: 'What to change' },
		{ name: 'value', type: 'string', rest: true, description: 'New value' },
	],
	async run(ctx) {
		const action = ctx.get('action').toLowerCase();
		const value = ctx.get('value')?.trim() ?? '';
		const id = ctx.guild.id;
		const w = (await db.getConfig(id)).welcome;
		const onOff = v => ['on', 'yes', 'true', '1'].includes(v.toLowerCase());

		switch (action) {
			case 'on':
				if (!w.channel) return ctx.reply(fail(`Pick a channel first: \`${ctx.prefix} welcome channel #channel\``));
				await db.updateConfig(id, { welcome: { enabled: true } });
				return ctx.reply(ok('Welcome messages **enabled**.'));
			case 'off':
				await db.updateConfig(id, { welcome: { enabled: false } });
				return ctx.reply(ok('Welcome messages **disabled**.'));
			case 'channel': {
				const chId = value.match(/(\d{17,20})/)?.[1];
				const channel = chId && ctx.guild.channels.cache.get(chId);
				if (!channel?.isTextBased()) return ctx.reply(fail('Mention a text channel, e.g. #welcome'));
				await db.updateConfig(id, { welcome: { channel: channel.id, enabled: true } });
				return ctx.reply(ok(`Welcome messages will be sent in ${channel} (enabled).`));
			}
			case 'message':
			case 'title':
			case 'description':
				await db.updateConfig(id, { welcome: { [action]: value || null } });
				return ctx.reply(ok(value ? `Welcome ${action} updated.` : `Welcome ${action} removed.`));
			case 'color': {
				const c = parseColor(value);
				if (!c) return ctx.reply(fail('Use a hex color, e.g. #40E0D0'));
				await db.updateConfig(id, { welcome: { color: c } });
				return ctx.reply(ok(`Color changed to **${c}**.`));
			}
			case 'background': {
				if (!value || value.toLowerCase() === 'reset') {
					await db.updateConfig(id, { welcome: { background: null } });
					return ctx.reply(ok('Background reset to the Stux one.'));
				}
				if (!isUrl(value)) return ctx.reply(fail('Send an image link (https://...png/jpg).'));
				await db.updateConfig(id, { welcome: { background: value } });
				return ctx.reply(ok(`Card background updated. Preview it with \`${ctx.prefix} test\`.`));
			}
			case 'card':
				await db.updateConfig(id, { welcome: { card: onOff(value) } });
				return ctx.reply(ok(`Image card **${onOff(value) ? 'enabled' : 'disabled'}**.`));
			case 'dm':
				await db.updateConfig(id, { welcome: { dm: onOff(value) } });
				return ctx.reply(ok(`Welcome DM **${onOff(value) ? 'enabled' : 'disabled'}**.`));
			default: {
				const e = embed()
					.setTitle('Welcome settings')
					.addFields(
						{ inline: true, name: 'Status', value: w.enabled ? '✅ Enabled' : '❌ Disabled' },
						{ inline: true, name: 'Channel', value: w.channel ? `<#${w.channel}>` : '—' },
						{ inline: true, name: 'Color', value: w.color },
						{ inline: true, name: 'Card', value: w.card ? 'Yes' : 'No' },
						{ inline: true, name: 'DM', value: w.dm ? 'Yes' : 'No' },
						{ inline: true, name: 'Background', value: w.background ? `[image](${w.background})` : 'Stux' },
						{ name: 'Message', value: w.message || '—' },
						{ name: 'Title', value: w.title || '—' },
						{ name: 'Description', value: (w.description || '—').slice(0, 1000) },
					);
				return ctx.reply({ embeds: [e] });
			}
		}
	},
};
