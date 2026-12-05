const giveaways = require('../../lib/giveaways');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'gend',
	description: 'Termina un giveaway ya (ID del mensaje)',
	usage: '<id del mensaje>',
	perms: ['ManageGuild'],
	options: [{ name: 'id', type: 'string', required: true, description: 'ID del mensaje del giveaway' }],
	async run(ctx) {
		const res = await giveaways.end(ctx.client, ctx.get('id').replace(/\D/g, ''));
		return ctx.reply(res.error ? fail(res.error) : ok('Giveaway terminado.'));
	},
};
