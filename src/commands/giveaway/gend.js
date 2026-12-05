const giveaways = require('../../lib/giveaways');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'gend',
	description: 'End a giveaway now (message ID)',
	usage: '<message id>',
	perms: ['ManageGuild'],
	options: [{ name: 'id', type: 'string', required: true, description: 'Giveaway message ID' }],
	async run(ctx) {
		const res = await giveaways.end(ctx.client, ctx.get('id').replace(/\D/g, ''));
		return ctx.reply(res.error ? fail(res.error) : ok('Giveaway ended.'));
	},
};
