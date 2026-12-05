const { AttachmentBuilder } = require('discord.js');
const { downloadVideo, cleanup } = require('../../lib/media');
const { fail, info, isUrl } = require('../../lib/util');

// One download at a time per user
const busy = new Set();

module.exports = {
	name: 'download',
	aliases: ['dl', 'video'],
	description: 'Download a video from a link (TikTok, YouTube, Instagram, X, etc.) and send it',
	usage: '<link>',
	options: [{ name: 'link', type: 'string', required: true, description: 'Video link' }],
	async run(ctx) {
		// Accept "st download video <link>" too
		const text = ctx.get('link') ?? '';
		const url = (ctx.message ? ctx.message.content : text).match(/https?:\/\/\S+/i)?.[0] ?? text;
		if (!isUrl(url)) return ctx.reply(fail('Send a valid link, e.g. `st download https://...`'));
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
