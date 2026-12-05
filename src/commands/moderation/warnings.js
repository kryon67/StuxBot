const db = require('../../lib/db');
const { embed, info } = require('../../lib/util');

module.exports = {
	name: 'warnings',
	aliases: ['warns'],
	description: 'Show a user\'s warnings',
	usage: '@user',
	perms: ['ModerateMembers'],
	options: [{ name: 'user', type: 'user', required: true, description: 'User' }],
	async run(ctx) {
		const user = ctx.get('user');
		const { rows } = await db.query(
			'SELECT * FROM warnings WHERE guild_id = $1 AND user_id = $2 ORDER BY created_at DESC LIMIT 15',
			[ctx.guild.id, user.id],
		);
		if (!rows.length) return ctx.reply(info(`**${user.tag}** has no warnings.`));
		const lines = rows.map(w => `**#${w.id}** <t:${Math.floor(new Date(w.created_at) / 1000)}:R> by <@${w.mod_id}>: ${w.reason}`);
		return ctx.reply({ embeds: [embed().setTitle(`Warnings for ${user.tag}`).setDescription(lines.join('\n'))] });
	},
};
