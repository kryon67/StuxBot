const { PermissionsBitField } = require('discord.js');

// Fixed channel where every drop goes (no channel argument needed)
const DROP_CHANNEL_ID = '1580019125680480296';
const STEP_DELAY = 2000; // ms between the messages of one drop

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Drops run one at a time: a new one waits until the previous one is done
let queue = Promise.resolve();

module.exports = {
	name: 'dropkey',
	description: 'Drop a key in the key channel ("Use Key..." -> 67 -> your message)',
	usage: '<message> [true|false]',
	extra: 'Sends "Use Key...", waits 2 seconds, sends 67, waits again and then sends your message. A trailing true/false is not part of the message: true = ping @everyone with it.',
	perms: ['ManageMessages'],
	options: [
		{ name: 'key', type: 'string', rest: true, required: true, description: 'The key / message to drop' },
		{ name: 'ping', type: 'boolean', description: 'Ping @everyone with the message (default: false)' },
	],
	async run(ctx) {
		let text = (ctx.get('key') ?? '').toString();
		let ping = ctx.get('ping') === true;

		// Prefix: a final "true"/"false" is only the ping switch, never part of the message
		if (!ctx.isSlash) {
			const m = text.match(/(?:^|\s)(true|false)\s*$/i);
			if (m) {
				ping = m[1].toLowerCase() === 'true';
				text = text.slice(0, m.index).trim();
			}
		}
		text = text.trim().slice(0, 1900);
		if (!text) return ctx.reply({ content: '❌ Write the key or message to drop.' }, { ephemeral: true });

		const target = await ctx.client.channels.fetch(DROP_CHANNEL_ID).catch(() => null);
		if (!target?.isTextBased?.()) return ctx.reply({ content: '❌ I can\'t find the drop channel.' }, { ephemeral: true });
		if (!target.permissionsFor(ctx.guild.members.me)?.has(['ViewChannel', 'SendMessages'])) {
			return ctx.reply({ content: '❌ I can\'t send messages in the drop channel.' }, { ephemeral: true });
		}

		// Only people who can ping @everyone may make the bot ping
		const canPing = ctx.member.permissions.has(PermissionsBitField.Flags.MentionEveryone);
		const doPing = ping && canPing;
		const noPing = { parse: [] };

		// Answer first (slash commands must reply within 3 seconds), then run the drop
		if (ctx.isSlash) await ctx.reply({ content: `✅ Dropping in <#${target.id}>${doPing ? ' with @everyone' : ''}...` }, { ephemeral: true });
		else await ctx.message.delete().catch(() => {});

		queue = queue.then(async () => {
			await target.send({ content: 'Use Key...', allowedMentions: noPing });
			await sleep(STEP_DELAY);
			await target.send({ content: '67', allowedMentions: noPing });
			await sleep(STEP_DELAY);
			await target.send(doPing
				? { content: `@everyone ${text}`, allowedMentions: { parse: ['everyone'] } }
				: { content: text, allowedMentions: noPing });
		}).catch(err => console.error('dropkey failed:', err));
	},
};
