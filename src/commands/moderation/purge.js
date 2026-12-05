const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'purge',
	aliases: ['clear', 'clean'],
	description: 'Borra mensajes del canal (máx 100; opcional: solo de un usuario)',
	usage: '<cantidad> [@usuario]',
	perms: ['ManageMessages'],
	options: [
		{ name: 'cantidad', type: 'integer', required: true, min: 1, max: 100, description: 'Cuántos mensajes (1-100)' },
		{ name: 'usuario', type: 'user', description: 'Solo mensajes de este usuario' },
	],
	async run(ctx) {
		const amount = ctx.get('cantidad');
		const user = ctx.get('usuario');
		if (!amount || amount < 1 || amount > 100) return ctx.reply(fail('La cantidad debe ser de 1 a 100.'));
		await ctx.defer(true);
		// Remove the command message itself first for prefix use
		if (ctx.message) await ctx.message.delete().catch(() => {});
		let messages = await ctx.channel.messages.fetch({ limit: 100 });
		if (user) messages = messages.filter(m => m.author.id === user.id);
		const toDelete = [...messages.values()].slice(0, amount);
		const deleted = await ctx.channel.bulkDelete(toDelete, true);
		const note = deleted.size < toDelete.length ? ' (los de más de 14 días no se pueden borrar)' : '';
		const reply = await ctx.reply(ok(`Borré **${deleted.size}** mensajes${note}.`));
		if (!ctx.isSlash) setTimeout(() => reply?.delete().catch(() => {}), 4000);
	},
};
