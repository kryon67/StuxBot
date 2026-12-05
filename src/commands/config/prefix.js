const db = require('../../lib/db');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'prefix',
	description: 'Cambia el prefijo del bot (por defecto: st)',
	usage: '<nuevo prefijo>',
	perms: ['ManageGuild'],
	options: [{ name: 'prefijo', type: 'string', required: true, description: 'Nuevo prefijo, ej. st' }],
	async run(ctx) {
		const p = ctx.get('prefijo').trim();
		if (!p || p.length > 5 || /\s/.test(p)) return ctx.reply(fail('El prefijo debe tener de 1 a 5 caracteres y sin espacios.'));
		await db.updateConfig(ctx.guild.id, { prefix: p });
		return ctx.reply(ok(`Prefijo cambiado a **${p}**. Ejemplo: \`${p} help\``));
	},
};
