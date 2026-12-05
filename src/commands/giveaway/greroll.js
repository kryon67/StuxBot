const giveaways = require('../../lib/giveaways');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'greroll',
	description: 'Saca nuevo(s) ganador(es) de un giveaway terminado',
	usage: '<id del mensaje>',
	perms: ['ManageGuild'],
	options: [{ name: 'id', type: 'string', required: true, description: 'ID del mensaje del giveaway' }],
	async run(ctx) {
		const res = await giveaways.end(ctx.client, ctx.get('id').replace(/\D/g, ''), { reroll: true });
		return ctx.reply(res.error ? fail(res.error) : ok('Nuevo ganador elegido.'));
	},
};
