const { canAct } = require('../../lib/mod');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'nick',
	description: 'Cambia el apodo de un miembro (vacío para quitarlo)',
	usage: '@usuario [apodo]',
	perms: ['ManageNicknames'],
	options: [
		{ name: 'usuario', type: 'member', required: true, description: 'Miembro' },
		{ name: 'apodo', type: 'string', rest: true, description: 'Nuevo apodo' },
	],
	async run(ctx) {
		const member = ctx.get('usuario');
		const nick = ctx.get('apodo');
		if (member?.id !== ctx.user.id) {
			const err = canAct(ctx, member, 'cambiar el apodo');
			if (err) return ctx.reply(fail(err));
		}
		if (!member.manageable) return ctx.reply(fail('No puedo cambiar el apodo de esa persona.'));
		await member.setNickname(nick ? nick.slice(0, 32) : null, ctx.user.tag);
		return ctx.reply(ok(nick ? `Apodo cambiado a **${nick}**.` : 'Apodo quitado.'));
	},
};
