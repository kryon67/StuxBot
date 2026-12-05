const { embed } = require('../../lib/util');

module.exports = {
	name: 'avatar',
	aliases: ['av', 'pfp'],
	description: 'Muestra el avatar de un usuario',
	usage: '[@usuario]',
	options: [{ name: 'usuario', type: 'user', description: 'Usuario' }],
	async run(ctx) {
		const user = ctx.get('usuario') || ctx.user;
		const url = user.displayAvatarURL({ size: 1024 });
		return ctx.reply({ embeds: [embed().setTitle(`Avatar de ${user.username}`).setURL(url).setImage(url)] });
	},
};
