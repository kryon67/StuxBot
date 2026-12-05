const giveaways = require('../../lib/giveaways');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'greroll',
	description: 'Pick new winner(s) for an ended giveaway',
	usage: '<message id>',
	perms: ['ManageGuild'],
	options: [{ name: 'id', type: 'string', required: true, description: 'Giveaway message ID' }],
	async run(ctx) {
		const res = await giveaways.end(ctx.client, ctx.get('id').replace(/\D/g, ''), { reroll: true });
		return ctx.reply(res.error ? fail(res.error) : ok('New winner picked.'));
	},
};
