const { embed } = require('../../lib/util');

module.exports = {
	name: 'avatar',
	aliases: ['av', 'pfp'],
	description: 'Show a user\'s avatar',
	usage: '[@user]',
	options: [{ name: 'user', type: 'user', description: 'User' }],
	async run(ctx) {
		const user = ctx.get('user') || ctx.user;
		const url = user.displayAvatarURL({ size: 1024 });
		return ctx.reply({ embeds: [embed().setTitle(`${user.username}'s avatar`).setURL(url).setImage(url)] });
	},
};
