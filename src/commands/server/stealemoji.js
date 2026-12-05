const { emojisIn, waitForMessage } = require('../../lib/image');
const { fail, ok } = require('../../lib/util');

// Copy custom emojis from another server into this one
module.exports = {
	name: 'stealemoji',
	aliases: ['steal', 'copyemoji'],
	description: 'Copy emojis from another server into this one',
	usage: '<emojis...> [name]   (or reply to a message with emojis)',
	perms: ['ManageGuildExpressions'],
	extra: [
		'`st stealemoji :pepe:` copies it with the same name',
		'`st stealemoji :pepe: sadfrog` copies it with a new name',
		'`st stealemoji :a: :b: :c:` copies several (max 10)',
		'Reply to a message that has emojis with `st stealemoji` to copy them.',
	].join('\n'),
	options: [
		{ name: 'emojis', type: 'string', rest: true, description: 'The emoji(s), and optionally a new name' },
	],
	async run(ctx) {
		const text = ctx.get('emojis') ?? '';
		let emojis = emojisIn(text);
		if (!emojis.length && ctx.message?.reference?.messageId) {
			const ref = await ctx.message.fetchReference().catch(() => null);
			emojis = emojisIn(ref?.content);
		}
		if (!emojis.length) {
			const msg = await waitForMessage(ctx, 'Send the emoji(s) you want to copy', m => emojisIn(m.content).length);
			emojis = emojisIn(msg?.content);
		}
		if (!emojis.length) return ctx.reply(fail('I didn\'t get any custom emoji. (Normal emojis like 😀 can\'t be copied.)'));

		// A new name only makes sense for a single emoji
		const newName = text.replace(/<a?:\w+:\d+>/g, '').trim().replace(/[^\w]/g, '_').slice(0, 32);
		const unique = [...new Map(emojis.map(e => [e.id, e])).values()].slice(0, 10);

		await ctx.defer();
		const done = [];
		const errors = [];
		for (const e of unique) {
			const name = unique.length === 1 && newName.length >= 2 ? newName : e.name;
			try {
				const created = await ctx.guild.emojis.create({ attachment: e.url.replace('?size=512', ''), name, reason: `stealemoji by ${ctx.user.tag}` });
				done.push(`${created}`);
			} catch (err) {
				errors.push(`\`${e.name}\`: ${err.message.replace(/^.*?:\s*/, '').slice(0, 80)}`);
			}
		}
		if (!done.length) return ctx.reply(fail(`Couldn't copy: ${errors.join(', ')}`));
		return ctx.reply(ok(`Copied ${done.join(' ')}${errors.length ? `\nFailed: ${errors.join(', ')}` : ''}`));
	},
};
