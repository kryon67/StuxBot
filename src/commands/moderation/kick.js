const { canAct, notify } = require('../../lib/mod');
const { modLog } = require('../../lib/logs');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'kick',
	description: 'Expulsa a un miembro del servidor',
	usage: '@usuario [razón]',
	perms: ['KickMembers'],
	options: [
		{ name: 'usuario', type: 'member', required: true, description: 'Miembro a expulsar' },
		{ name: 'razon', type: 'string', rest: true, description: 'Razón' },
	],
	async run(ctx) {
		const member = ctx.get('usuario');
		const reason = ctx.get('razon') || 'Sin razón';
		const err = canAct(ctx, member, 'expulsar');
		if (err) return ctx.reply(fail(err));
		if (!member.kickable) return ctx.reply(fail('No puedo expulsar a esa persona (mi rol está más abajo).'));
		await notify(member.user, ctx.guild, 'kick', reason);
		await member.kick(`${ctx.user.tag}: ${reason}`);
		modLog(ctx.guild, { action: 'Kick', moderator: ctx.user, reason, target: member.user });
		return ctx.reply(ok(`**${member.user.tag}** fue expulsado. Razón: ${reason}`));
	},
};
