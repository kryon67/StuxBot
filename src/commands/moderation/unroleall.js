const { bulkRole } = require('../../lib/bulkrole');
const { fail } = require('../../lib/util');

module.exports = {
	name: 'unroleall',
	aliases: ['removeroleall'],
	description: 'Remove a role from every member in the server',
	usage: '@role',
	perms: ['ManageRoles'],
	options: [{ name: 'role', type: 'role', required: true, description: 'Role to remove from everyone' }],
	async run(ctx) {
		const role = ctx.get('role');
		if (!role.editable) return ctx.reply(fail('That role is above mine. Move my role higher first.'));
		if (ctx.user.id !== ctx.guild.ownerId && role.position >= ctx.member.roles.highest.position) {
			return ctx.reply(fail('That role is equal to or higher than yours.'));
		}
		return bulkRole(ctx, role, 'remove');
	},
};
