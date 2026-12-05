const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'role',
	description: 'Give or remove a role from a member',
	usage: '@user @role',
	perms: ['ManageRoles'],
	options: [
		{ name: 'user', type: 'member', required: true, description: 'Member' },
		{ name: 'role', type: 'role', required: true, description: 'Role to give or remove' },
	],
	async run(ctx) {
		const member = ctx.get('user');
		const role = ctx.get('role');
		if (!member) return ctx.reply(fail('I couldn\'t find that member.'));
		if (!role.editable) return ctx.reply(fail('That role is above mine, I can\'t give it.'));
		if (ctx.user.id !== ctx.guild.ownerId && role.position >= ctx.member.roles.highest.position) {
			return ctx.reply(fail('That role is equal to or higher than yours.'));
		}
		if (member.roles.cache.has(role.id)) {
			await member.roles.remove(role, ctx.user.tag);
			return ctx.reply(ok(`Removed ${role} from **${member.user.tag}**.`));
		}
		await member.roles.add(role, ctx.user.tag);
		return ctx.reply(ok(`Gave ${role} to **${member.user.tag}**.`));
	},
};
