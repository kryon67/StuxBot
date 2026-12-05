const db = require('../../lib/db');
const { ok, fail, info } = require('../../lib/util');

module.exports = {
	name: 'autorole',
	aliases: ['roleadd', 'joinrole'],
	description: 'Role given automatically to everyone who joins (same command again removes it)',
	usage: '@role   (no role = show the list)',
	perms: ['ManageRoles'],
	extra: 'Example: `st roleadd @Member` → everyone who joins gets @Member. `st autorole reset` clears the list.',
	options: [{ name: 'role', type: 'role', description: 'Role to add or remove (empty = show list)' }],
	async run(ctx) {
		const role = ctx.get('role');
		const id = ctx.guild.id;
		const current = (await db.getConfig(id)).autoroles ?? [];
		if (!role) {
			if (ctx.message && /\breset\b/i.test(ctx.message.content)) {
				await db.updateConfig(id, { autoroles: [] });
				return ctx.reply(ok('Join roles cleared.'));
			}
			return ctx.reply(info(current.length ? `Join roles: ${current.map(r => `<@&${r}>`).join(' ')}` : 'No join roles set.'));
		}
		if (!role.editable) return ctx.reply(fail('That role is above mine. Move my role higher first.'));
		const had = current.includes(role.id);
		const next = had ? current.filter(r => r !== role.id) : [...current, role.id];
		await db.updateConfig(id, { autoroles: next });
		return ctx.reply(ok(had ? `${role} will no longer be given on join.` : `Everyone who joins will now get ${role}.`));
	},
};
