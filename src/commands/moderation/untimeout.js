const { modLog } = require('../../lib/logs');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'untimeout',
	aliases: ['unmute'],
	description: 'Quita el timeout a un miembro',
	usage: '@usuario',
	perms: ['ModerateMembers'],
	options: [{ name: 'usuario', type: 'member', required: true, description: 'Miembro' }],
	async run(ctx) {
		const member = ctx.get('usuario');
		if (!member) return ctx.reply(fail('No encontré a ese miembro.'));
		if (!member.isCommunicationDisabled()) return ctx.reply(fail('Esa persona no está silenciada.'));
		await member.timeout(null, `Quitado por ${ctx.user.tag}`);
		modLog(ctx.guild, { action: 'Untimeout', moderator: ctx.user, target: member.user });
		return ctx.reply(ok(`**${member.user.tag}** ya puede hablar.`));
	},
};
