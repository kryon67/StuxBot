const { PermissionsBitField } = require('discord.js');
const { imageFrom } = require('../../lib/image');

module.exports = {
	name: 'say',
	description: 'Make the bot say something (text and/or an image or video)',
	usage: '<text> [#channel]   (attach an image or video to send it too)',
	extra: 'Attach images/videos/files to your message, or reply to a message with media, and the bot sends them too. Put a #channel at the end (or start) to send it there.',
	perms: ['ManageMessages'],
	options: [
		{ name: 'text', type: 'string', rest: true, description: 'What the bot will say' },
		{ name: 'image', type: 'attachment', description: 'Image or file to send' },
		{ name: 'channel', type: 'channel', description: 'Channel to send it to (default: this one)' },
	],
	async run(ctx) {
		let text = ctx.get('text') ?? '';

		// Target channel: the slash option, or a #channel at the end / start of the text
		let target = ctx.get('channel') ?? null;
		if (!target) {
			const m = text.match(/(?:^|\s)<#(\d{17,20})>\s*$/) ?? text.match(/^\s*<#(\d{17,20})>(?:\s|$)/);
			const ch = m && ctx.guild.channels.cache.get(m[1]);
			if (ch) {
				target = ch;
				text = text.replace(m[0], ' ');
			}
		}
		text = text.trim().slice(0, 2000);
		target = target ?? ctx.channel;
		if (!target.isTextBased?.()) return ctx.reply({ content: '❌ I can only send messages to text channels.' }, { ephemeral: true });
		const need = ['ViewChannel', 'SendMessages'];
		if (!target.permissionsFor(ctx.member)?.has(need)) {
			return ctx.reply({ content: '❌ You can\'t send messages in that channel.' }, { ephemeral: true });
		}
		if (!target.permissionsFor(ctx.guild.members.me)?.has(need)) {
			return ctx.reply({ content: '❌ I can\'t send messages in that channel.' }, { ephemeral: true });
		}

		// Collect files by attachment id so nothing can be added twice
		const found = new Map();
		const add = a => { if (a?.url && !found.has(a.id ?? a.url)) found.set(a.id ?? a.url, { attachment: a.url, name: a.name }); };

		if (ctx.message) {
			// Prefix command: everything attached to the command message
			for (const a of ctx.message.attachments.values()) add(a);
			// No files of your own: reuse the media of the message you replied to
			if (!found.size && ctx.message.reference?.messageId) {
				const ref = await ctx.message.fetchReference().catch(() => null);
				for (const a of ref?.attachments?.values() ?? []) add(a);
				if (!found.size && ref) {
					const url = imageFrom(ref);
					if (url) found.set(url, { attachment: url });
				}
			}
		} else {
			// Slash command: the "image" option
			add(ctx.get('image'));
		}

		const files = [...found.values()].slice(0, 10);
		if (!text && !files.length) {
			return ctx.reply({ content: '❌ Write something or attach an image or video.' }, { ephemeral: true });
		}

		// Only people who can ping @everyone may make the bot ping
		const canPing = ctx.member.permissions.has(PermissionsBitField.Flags.MentionEveryone);
		const allowedMentions = canPing ? { parse: ['users', 'roles', 'everyone'] } : { parse: [] };
		const payload = { allowedMentions };
		if (text) payload.content = text;
		if (files.length) payload.files = files;

		await target.send(payload);
		if (ctx.isSlash) return ctx.reply({ content: `✅ Sent${target.id === ctx.channel.id ? '' : ` to <#${target.id}>`}.` }, { ephemeral: true });
		await ctx.message.delete().catch(() => {});
	},
};
