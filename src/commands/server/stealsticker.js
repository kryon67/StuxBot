const { waitForMessage } = require('../../lib/image');
const { fail, ok } = require('../../lib/util');

// Copy a sticker from another server into this one
module.exports = {
	name: 'stealsticker',
	aliases: ['copysticker'],
	description: 'Copy a sticker from another server into this one',
	usage: '[name]   (reply to a sticker, or send it after)',
	perms: ['ManageGuildExpressions'],
	extra: [
		'Reply to a message with a sticker: `st stealsticker`',
		'Or type `st stealsticker` and send the sticker when the bot asks.',
		'`st stealsticker cool cat` copies it with a new name.',
	].join('\n'),
	options: [
		{ name: 'name', type: 'string', rest: true, description: 'New name (default: same name)' },
	],
	async run(ctx) {
		let sticker = null;
		if (ctx.message?.reference?.messageId) {
			const ref = await ctx.message.fetchReference().catch(() => null);
			sticker = ref?.stickers.first() ?? null;
		}
		if (!sticker) {
			const msg = await waitForMessage(ctx, 'Send the sticker you want to copy', m => m.stickers.size);
			sticker = msg?.stickers.first() ?? null;
		}
		if (!sticker) return ctx.reply(fail('I didn\'t get a sticker.'));
		if (sticker.format === 3) return ctx.reply(fail('That sticker is a Lottie animation (Discord\'s own), it can\'t be copied.'));

		const name = (ctx.get('name') ?? '').trim().slice(0, 30) || sticker.name;
		await ctx.defer();
		try {
			const res = await fetch(sticker.url);
			if (!res.ok) throw new Error(`couldn't download it (${res.status})`);
			const buffer = Buffer.from(await res.arrayBuffer());
			if (buffer.length > 512 * 1024) throw new Error('it\'s bigger than 512 KB');
			const ext = sticker.format === 4 ? 'gif' : 'png';
			const created = await ctx.guild.stickers.create({
				description: `Copied by ${ctx.user.username}`,
				file: { attachment: buffer, name: `sticker.${ext}` },
				name: name.length >= 2 ? name : `${name}_`,
				reason: `stealsticker by ${ctx.user.tag}`,
				tags: sticker.tags?.split(',')[0]?.trim() || 'star',
			});
			await ctx.reply(ok(`Sticker **${created.name}** copied!`));
			return ctx.channel.send({ stickers: [created.id] }).catch(() => {});
		} catch (err) {
			return ctx.reply(fail(`Couldn't copy the sticker: ${err.message}`));
		}
	},
};
