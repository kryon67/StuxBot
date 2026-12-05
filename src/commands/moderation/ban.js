const { canAct, notify } = require('../../lib/mod');
const { modLog } = require('../../lib/logs');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'ban',
	description: 'Banea a un usuario del servidor',
	usage: '@usuario [razón]',
	perms: ['BanMembers'],
	options: [
		{ name: 'usuario', type: 'user', required: true, description: 'Usuario a banear' },
		{ name: 'razon', type: 'string', rest: true, description: 'Razón del ban' },
	],
	async run(ctx) {
		const user = ctx.get('usuario');
		const reason = ctx.get('razon') || 'Sin razón';
		const member = await ctx.guild.members.fetch(user.id).catch(() => null);
		if (member) {
			const err = canAct(ctx, member, 'banear');
			if (err) return ctx.reply(fail(err));
			if (!member.bannable) return ctx.reply(fail('No puedo banear a esa persona (mi rol está más abajo).'));
			await notify(user, ctx.guild, 'ban', reason);
		}
		await ctx.guild.members.ban(user.id, { deleteMessageSeconds: 0, reason: `${ctx.user.tag}: ${reason}` });
		modLog(ctx.guild, { action: 'Ban', moderator: ctx.user, reason, target: user });
		return ctx.reply(ok(`**${user.tag}** fue baneado. Razón: ${reason}`));
	},
};
