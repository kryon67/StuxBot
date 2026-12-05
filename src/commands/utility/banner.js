const { embed, fail } = require('../../lib/util');

module.exports = {
	name: 'banner',
	description: 'Show a user\'s profile banner',
	usage: '[@user]',
	options: [{ name: 'user', type: 'user', description: 'User' }],
	async run(ctx) {
		const user = await (ctx.get('user') || ctx.user).fetch(true);
		const url = user.bannerURL({ size: 1024 });
		if (!url) return ctx.reply(fail(`**${user.username}** has no banner.`));
		return ctx.reply({ embeds: [embed().setTitle(`${user.username}'s banner`).setURL(url).setImage(url)] });
	},
};
