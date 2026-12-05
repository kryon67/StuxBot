const { canAct } = require('../../lib/mod');
const { ok, fail } = require('../../lib/util');

module.exports = {
	name: 'nick',
	description: 'Change a member\'s nickname (empty to reset)',
	usage: '@user [nickname]',
	perms: ['ManageNicknames'],
	options: [
		{ name: 'user', type: 'member', required: true, description: 'Member' },
		{ name: 'nickname', type: 'string', rest: true, description: 'New nickname' },
	],
	async run(ctx) {
		const member = ctx.get('user');
		const nick = ctx.get('nickname');
		if (member?.id !== ctx.user.id) {
			const err = canAct(ctx, member, 'change the nickname of');
			if (err) return ctx.reply(fail(err));
		}
		if (!member.manageable) return ctx.reply(fail('I can\'t change that member\'s nickname.'));
		await member.setNickname(nick ? nick.slice(0, 32) : null, ctx.user.tag);
		return ctx.reply(ok(nick ? `Nickname changed to **${nick}**.` : 'Nickname reset.'));
	},
};
