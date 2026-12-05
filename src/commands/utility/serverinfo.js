const { embed } = require('../../lib/util');

module.exports = {
	name: 'serverinfo',
	aliases: ['si', 'server'],
	description: 'Información del servidor',
	options: [],
	async run(ctx) {
		const g = ctx.guild;
		const e = embed()
			.setTitle(g.name)
			.setThumbnail(g.iconURL({ size: 256 }))
			.addFields(
				{ inline: true, name: 'Dueño', value: `<@${g.ownerId}>` },
				{ inline: true, name: 'Miembros', value: `${g.memberCount}` },
				{ inline: true, name: 'Boosts', value: `${g.premiumSubscriptionCount ?? 0} (nivel ${g.premiumTier})` },
				{ inline: true, name: 'Canales', value: `${g.channels.cache.size}` },
				{ inline: true, name: 'Roles', value: `${g.roles.cache.size}` },
				{ inline: true, name: 'Creado', value: `<t:${Math.floor(g.createdTimestamp / 1000)}:R>` },
			);
		if (g.bannerURL()) e.setImage(g.bannerURL({ size: 1024 }));
		return ctx.reply({ embeds: [e] });
	},
};
