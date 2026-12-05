const { embed } = require('../../lib/util');

module.exports = {
	name: 'userinfo',
	aliases: ['ui', 'whois'],
	description: 'Información de un usuario',
	usage: '[@usuario]',
	options: [{ name: 'usuario', type: 'user', description: 'Usuario' }],
	async run(ctx) {
		const user = ctx.get('usuario') || ctx.user;
		const member = await ctx.guild.members.fetch(user.id).catch(() => null);
		const ts = d => `<t:${Math.floor(d / 1000)}:R>`;
		const e = embed()
			.setTitle(user.tag)
			.setThumbnail(user.displayAvatarURL({ size: 256 }))
			.addFields(
				{ inline: true, name: 'ID', value: user.id },
				{ inline: true, name: 'Cuenta creada', value: ts(user.createdTimestamp) },
			);
		if (member) {
			const roles = member.roles.cache.filter(r => r.id !== ctx.guild.id).sort((a, b) => b.position - a.position);
			e.addFields(
				{ inline: true, name: 'Entró', value: ts(member.joinedTimestamp) },
				{ name: `Roles (${roles.size})`, value: roles.size ? roles.first(15).map(r => `${r}`).join(' ') : 'Ninguno' },
			);
			if (member.premiumSince) e.addFields({ inline: true, name: 'Booster desde', value: ts(member.premiumSinceTimestamp) });
		}
		return ctx.reply({ embeds: [e] });
	},
};
