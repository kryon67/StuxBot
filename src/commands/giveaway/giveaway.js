const giveaways = require('../../lib/giveaways');
const { ok, fail, parseDuration, formatDuration } = require('../../lib/util');

module.exports = {
	name: 'giveaway',
	aliases: ['gstart'],
	description: 'Start a giveaway: time, winners and prize (attach an image to show it)',
	usage: '<time> <winners> <prize> [image link]   e.g. 1h 1 Nitro',
	perms: ['ManageGuild'],
	extra: 'Attach a picture to the message (or paste an image link at the end) and it shows in the giveaway.',
	options: [
		{ name: 'time', type: 'duration', required: true, description: 'Duration: 30m, 1h, 2d' },
		{ name: 'winners', type: 'integer', required: true, min: 1, max: 20, description: 'How many winners' },
		{ name: 'prize', type: 'string', required: true, rest: true, description: 'What is being given away' },
		{ name: 'image', type: 'attachment', description: 'Image shown in the giveaway' },
		{ name: 'channel', type: 'channel', description: 'Channel (default: this one)' },
	],
	async run(ctx) {
		const ms = parseDuration(ctx.get('time'));
		const winners = ctx.get('winners');
		let prize = ctx.get('prize');
		if (!ms || ms < 10e3 || ms > 30 * 864e5) return ctx.reply(fail('Invalid time (10s to 30d).'));
		if (!winners || winners < 1 || winners > 20) return ctx.reply(fail('Winners: 1 to 20.'));

		// Image: attachment, or a link typed at the end of the prize
		const link = prize.match(/https?:\/\/\S+/i)?.[0];
		if (link) prize = prize.replace(link, '').trim();
		prize = prize.slice(0, 200);
		if (!prize) return ctx.reply(fail('Write the prize.'));
		const file = ctx.get('image');
		if (file && !file.contentType?.startsWith('image/')) return ctx.reply(fail('The attachment must be an image.'));
		const image = file?.url ?? link ?? null;

		const channel = ctx.get('channel') || ctx.channel;
		const msg = await giveaways.create(channel, { durationMs: ms, host: ctx.user, image, prize, winners });
		if (ctx.message) await ctx.message.delete().catch(() => {});
		return ctx.reply(ok(`Giveaway for **${prize}** started in ${channel} (${formatDuration(ms)}). ID: \`${msg.id}\``), { ephemeral: true });
	},
};
