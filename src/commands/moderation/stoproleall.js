const { cancel } = require('../../lib/bulkrole');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'stoproleall',
	description: 'Cancel a running roleall / unroleall',
	perms: ['ManageRoles'],
	options: [],
	async run(ctx) {
		return ctx.reply(cancel(ctx.guild.id) ? ok('Cancelling...') : fail('Nothing is running.'));
	},
};
