const { canAct, notify } = require('../../lib/mod');
const { modLog } = require('../../lib/logs');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'softban',
	description: 'Banea y desbanea para borrar los mensajes del último día',
	usage: '@usuario [razón]',
	perms: ['BanMembers'],
	options: [
		{ name: 'usuario', type: 'member', required: true, description: 'Miembro' },
		{ name: 'razon', type: 'string', rest: true, description: 'Razón' },
	],
	async run(ctx) {
		const member = ctx.get('usuario');
		const reason = ctx.get('razon') || 'Sin razón';
		const err = canAct(ctx, member, 'softbanear');
		if (err) return ctx.reply(fail(err));
		if (!member.bannable) return ctx.reply(fail('No puedo banear a esa persona (mi rol está más abajo).'));
		await notify(member.user, ctx.guild, 'softban (kick + borrado de mensajes)', reason);
		await ctx.guild.members.ban(member.id, { deleteMessageSeconds: 86400, reason: `Softban por ${ctx.user.tag}: ${reason}` });
		await ctx.guild.members.unban(member.id, 'Softban');
		modLog(ctx.guild, { action: 'Softban', moderator: ctx.user, reason, target: member.user });
		return ctx.reply(ok(`**${member.user.tag}** recibió softban (sus mensajes del último día fueron borrados).`));
	},
};
