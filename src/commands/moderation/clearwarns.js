const db = require('../../lib/db');
const { ok } = require('../../lib/util');

module.exports = {
	name: 'clearwarns',
	description: 'Borra todas las advertencias de un usuario',
	usage: '@usuario',
	perms: ['ModerateMembers'],
	options: [{ name: 'usuario', type: 'user', required: true, description: 'Usuario' }],
	async run(ctx) {
		const user = ctx.get('usuario');
		const { rowCount } = await db.query('DELETE FROM warnings WHERE guild_id = $1 AND user_id = $2', [ctx.guild.id, user.id]);
		return ctx.reply(ok(`Borré **${rowCount}** advertencias de **${user.tag}**.`));
	},
};
