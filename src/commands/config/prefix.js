const db = require('../../lib/db');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'prefix',
	description: 'Change the bot prefix (default: st)',
	usage: '<new prefix>',
	perms: ['ManageGuild'],
	options: [{ name: 'prefix', type: 'string', required: true, description: 'New prefix, e.g. st' }],
	async run(ctx) {
		const p = ctx.get('prefix').trim();
		if (!p || p.length > 5 || /\s/.test(p)) return ctx.reply(fail('The prefix must be 1-5 characters with no spaces.'));
		await db.updateConfig(ctx.guild.id, { prefix: p });
		return ctx.reply(ok(`Prefix changed to **${p}**. Example: \`${p} help\``));
	},
};
