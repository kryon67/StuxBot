const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'role',
	description: 'Da o quita un rol a un miembro',
	usage: '@usuario @rol',
	perms: ['ManageRoles'],
	options: [
		{ name: 'usuario', type: 'member', required: true, description: 'Miembro' },
		{ name: 'rol', type: 'role', required: true, description: 'Rol a dar o quitar' },
	],
	async run(ctx) {
		const member = ctx.get('usuario');
		const role = ctx.get('rol');
		if (!member) return ctx.reply(fail('No encontré a ese miembro.'));
		if (!role.editable) return ctx.reply(fail('Ese rol está arriba del mío, no lo puedo dar.'));
		if (ctx.user.id !== ctx.guild.ownerId && role.position >= ctx.member.roles.highest.position) {
			return ctx.reply(fail('Ese rol es igual o más alto que el tuyo.'));
		}
		if (member.roles.cache.has(role.id)) {
			await member.roles.remove(role, ctx.user.tag);
			return ctx.reply(ok(`Quité ${role} a **${member.user.tag}**.`));
		}
		await member.roles.add(role, ctx.user.tag);
		return ctx.reply(ok(`Di ${role} a **${member.user.tag}**.`));
	},
};
