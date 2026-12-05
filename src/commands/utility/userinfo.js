const { embed } = require('../../lib/util');

module.exports = {
	name: 'userinfo',
	aliases: ['ui', 'whois'],
	description: 'Info about a user',
	usage: '[@user]',
	options: [{ name: 'user', type: 'user', description: 'User' }],
	async run(ctx) {
		const user = ctx.get('user') || ctx.user;
		const member = await ctx.guild.members.fetch(user.id).catch(() => null);
		const ts = d => `<t:${Math.floor(d / 1000)}:R>`;
		const e = embed()
			.setTitle(user.tag)
			.setThumbnail(user.displayAvatarURL({ size: 256 }))
			.addFields(
				{ inline: true, name: 'ID', value: user.id },
				{ inline: true, name: 'Account created', value: ts(user.createdTimestamp) },
			);
		if (member) {
			const roles = member.roles.cache.filter(r => r.id !== ctx.guild.id).sort((a, b) => b.position - a.position);
			e.addFields(
				{ inline: true, name: 'Joined', value: ts(member.joinedTimestamp) },
				{ name: `Roles (${roles.size})`, value: roles.size ? roles.first(15).map(r => `${r}`).join(' ') : 'None' },
			);
			if (member.premiumSince) e.addFields({ inline: true, name: 'Boosting since', value: ts(member.premiumSinceTimestamp) });
		}
		return ctx.reply({ embeds: [e] });
	},
};
