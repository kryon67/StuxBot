const db = require('../../lib/db');
const { embed, info } = require('../../lib/util');

module.exports = {
	name: 'warnings',
	aliases: ['warns'],
	description: 'Muestra las advertencias de un usuario',
	usage: '@usuario',
	perms: ['ModerateMembers'],
	options: [{ name: 'usuario', type: 'user', required: true, description: 'Usuario' }],
	async run(ctx) {
		const user = ctx.get('usuario');
		const { rows } = await db.query(
			'SELECT * FROM warnings WHERE guild_id = $1 AND user_id = $2 ORDER BY created_at DESC LIMIT 15',
			[ctx.guild.id, user.id],
		);
		if (!rows.length) return ctx.reply(info(`**${user.tag}** no tiene advertencias.`));
		const lines = rows.map(w => `**#${w.id}** <t:${Math.floor(new Date(w.created_at) / 1000)}:R> por <@${w.mod_id}>: ${w.reason}`);
		return ctx.reply({ embeds: [embed().setTitle(`Advertencias de ${user.tag}`).setDescription(lines.join('\n'))] });
	},
};
