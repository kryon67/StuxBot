const { modLog } = require('../../lib/logs');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'unban',
	description: 'Quita el ban a un usuario (por ID)',
	usage: '<id> [razón]',
	perms: ['BanMembers'],
	options: [
		{ name: 'id', type: 'string', required: true, description: 'ID del usuario' },
		{ name: 'razon', type: 'string', rest: true, description: 'Razón' },
	],
	async run(ctx) {
		const id = (ctx.get('id') || '').replace(/\D/g, '');
		const reason = ctx.get('razon') || 'Sin razón';
		const ban = await ctx.guild.bans.fetch(id).catch(() => null);
		if (!ban) return ctx.reply(fail('Ese usuario no está baneado.'));
		await ctx.guild.members.unban(id, `${ctx.user.tag}: ${reason}`);
		modLog(ctx.guild, { action: 'Unban', moderator: ctx.user, reason, target: ban.user });
		return ctx.reply(ok(`**${ban.user.tag}** ya no está baneado.`));
	},
};
