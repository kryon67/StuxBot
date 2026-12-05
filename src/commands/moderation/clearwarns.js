const db = require('../../lib/db');
const { ok } = require('../../lib/util');

module.exports = {
	name: 'clearwarns',
	description: 'Delete all warnings of a user',
	usage: '@user',
	perms: ['ModerateMembers'],
	options: [{ name: 'user', type: 'user', required: true, description: 'User' }],
	async run(ctx) {
		const user = ctx.get('user');
		const { rowCount } = await db.query('DELETE FROM warnings WHERE guild_id = $1 AND user_id = $2', [ctx.guild.id, user.id]);
		return ctx.reply(ok(`Deleted **${rowCount}** warnings from **${user.tag}**.`));
	},
};
