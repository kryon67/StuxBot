const { AttachmentBuilder } = require('discord.js');
const { downloadVideo, cleanup } = require('../../lib/media');
const { fail, info, isUrl } = require('../../lib/util');

// One download at a time per user
const busy = new Set();

module.exports = {
	name: 'download',
	aliases: ['dl', 'video'],
	description: 'Download a video from a link (TikTok, YouTube, Instagram, X, etc.) and send it',
	usage: '<link> (or reply to a message with a link)',
	options: [{ name: 'link', type: 'string', required: false, description: 'Video link (or reply to a message that has one)' }],
	async run(ctx) {
		// Accept "st download video <link>" too
		const text = ctx.get('link') ?? '';
		const find = str => String(str ?? '').match(/https?:\/\/[^\s<>]+/i)?.[0];
		let url = find(ctx.message ? ctx.message.content : text) ?? find(text);
		// No link in the command: use the link in the message being replied to
		if (!url && ctx.message?.reference?.messageId) {
			const ref = await ctx.message.fetchReference().catch(() => null);
			if (ref) {
				url = find(ref.content)
					?? ref.embeds.map(e => e.url ?? find(e.description)).find(Boolean);
			}
		}
		if (!isUrl(url)) return ctx.reply(fail('Send a valid link or reply to a message with one, e.g. `st download https://...`'));
		if (busy.has(ctx.user.id)) return ctx.reply(fail('Wait for your previous download to finish.'));

		busy.add(ctx.user.id);
		await ctx.defer();
		await ctx.reply(info('⏳ Downloading video...'));
		let result;
		try {
			result = await downloadVideo(url, ctx.guild);
			const file = new AttachmentBuilder(result.file, { name: 'video.mp4' });
			await ctx.reply({ content: `🎬 **${result.title.slice(0, 180)}**\nRequested by ${ctx.user}`, embeds: [], files: [file] });
		} catch (err) {
			await ctx.reply(fail(`Couldn't download that video: ${err.message}`));
		} finally {
			busy.delete(ctx.user.id);
			cleanup(result?.dir);
		}
	},
};
