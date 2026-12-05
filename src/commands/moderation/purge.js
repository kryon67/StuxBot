const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'purge',
	aliases: ['clear', 'clean'],
	description: 'Delete messages in this channel (max 100, optionally only from one user)',
	usage: '<amount> [@user]',
	perms: ['ManageMessages'],
	options: [
		{ name: 'amount', type: 'integer', required: true, min: 1, max: 100, description: 'How many messages (1-100)' },
		{ name: 'user', type: 'user', description: 'Only messages from this user' },
	],
	async run(ctx) {
		const amount = ctx.get('amount');
		const user = ctx.get('user');
		if (!amount || amount < 1 || amount > 100) return ctx.reply(fail('Amount must be between 1 and 100.'));
		await ctx.defer(true);
		// Remove the command message itself first for prefix use
		if (ctx.message) await ctx.message.delete().catch(() => {});
		let messages = await ctx.channel.messages.fetch({ limit: 100 });
		if (user) messages = messages.filter(m => m.author.id === user.id);
		const toDelete = [...messages.values()].slice(0, amount);
		const deleted = await ctx.channel.bulkDelete(toDelete, true);
		const note = deleted.size < toDelete.length ? ' (messages older than 14 days can\'t be deleted)' : '';
		const reply = await ctx.reply(ok(`Deleted **${deleted.size}** messages${note}.`));
		if (!ctx.isSlash) setTimeout(() => reply?.delete().catch(() => {}), 4000);
	},
};
