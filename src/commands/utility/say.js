const { PermissionsBitField } = require('discord.js');
const { imageFrom } = require('../../lib/image');

module.exports = {
	name: 'say',
	description: 'Make the bot say something (text and/or an image)',
	usage: '<text>   (attach an image to send it too)',
	extra: 'Attach images/files to your message, or reply to a message with an image, and the bot sends them too.',
	perms: ['ManageMessages'],
	options: [
		{ name: 'text', type: 'string', rest: true, description: 'What the bot will say' },
		{ name: 'image', type: 'attachment', description: 'Image or file to send' },
	],
	async run(ctx) {
		const text = (ctx.get('text') ?? '').slice(0, 2000);
		// Files: the slash option, or everything attached to the message
		const files = [];
		if (ctx.message) {
			// Prefix command: the "image" option is just the first attachment, so use the list only
			for (const a of ctx.message.attachments.values()) files.push({ attachment: a.url, name: a.name });
		} else {
			const opt = ctx.get('image');
			if (opt?.url) files.push({ attachment: opt.url, name: opt.name });
		}
		// Replying to a message with media and no file of your own: send that media
		if (!files.length && ctx.message?.reference?.messageId) {
			const ref = await ctx.message.fetchReference().catch(() => null);
			// Every attachment of that message (images, videos, files), else its embed/sticker image
			for (const att of ref?.attachments?.values() ?? []) files.push({ attachment: att.url, name: att.name });
			const url = ref && !files.length && imageFrom(ref);
			if (url) files.push({ attachment: url });
		}
		if (!text && !files.length) {
			return ctx.reply({ content: '❌ Write something or attach an image.' }, { ephemeral: true });
		}
		// Only people who can ping @everyone may make the bot ping
		const canPing = ctx.member.permissions.has(PermissionsBitField.Flags.MentionEveryone);
		const allowedMentions = canPing ? { parse: ['users', 'roles', 'everyone'] } : { parse: [] };
		const payload = { allowedMentions, files };
		if (text) payload.content = text;
		if (ctx.isSlash) {
			await ctx.channel.send(payload);
			return ctx.reply({ content: '✅ Sent.' }, { ephemeral: true });
		}
		await ctx.channel.send(payload);
		await ctx.message.delete().catch(() => {});
	},
};
