const { modLog } = require('../../lib/logs');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'untimeout',
	aliases: ['unmute'],
	description: 'Remove a member\'s timeout',
	usage: '@user',
	perms: ['ModerateMembers'],
	options: [{ name: 'user', type: 'member', required: true, description: 'Member' }],
	async run(ctx) {
		const member = ctx.get('user');
		if (!member) return ctx.reply(fail('I couldn\'t find that member.'));
		if (!member.isCommunicationDisabled()) return ctx.reply(fail('That member is not timed out.'));
		await member.timeout(null, `Removed by ${ctx.user.tag}`);
		modLog(ctx.guild, { action: 'Untimeout', moderator: ctx.user, target: member.user });
		return ctx.reply(ok(`**${member.user.tag}** can talk again.`));
	},
};
