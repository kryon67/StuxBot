const db = require('../../lib/db');
const { ok, fail, info } = require('../../lib/util');

module.exports = {
	name: 'autorole',
	description: 'Roles que se dan solos al entrar (agrega o quita con el mismo comando)',
	usage: '<@rol|lista|reset>',
	perms: ['ManageRoles'],
	options: [{ name: 'rol', type: 'role', description: 'Rol a agregar o quitar (vacío = ver lista)' }],
	async run(ctx) {
		const role = ctx.get('rol');
		const id = ctx.guild.id;
		const current = (await db.getConfig(id)).autoroles ?? [];
		if (!role) {
			if (ctx.message && /reset/i.test(ctx.message.content)) {
				await db.updateConfig(id, { autoroles: [] });
				return ctx.reply(ok('Autoroles borrados.'));
			}
			return ctx.reply(info(current.length ? `Autoroles: ${current.map(r => `<@&${r}>`).join(' ')}` : 'No hay autoroles.'));
		}
		if (!role.editable) return ctx.reply(fail('Ese rol está arriba del mío; súbeme de rol primero.'));
		const next = current.includes(role.id) ? current.filter(r => r !== role.id) : [...current, role.id];
		await db.updateConfig(id, { autoroles: next });
		return ctx.reply(ok(current.includes(role.id) ? `Quité ${role} de los autoroles.` : `Ahora ${role} se da al entrar.`));
	},
};
