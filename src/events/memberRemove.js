// Member left: leave message
const db = require('../lib/db');
const { embed, fillTemplate, COLORS } = require('../lib/util');

module.exports = {
	name: 'guildMemberRemove',
	async run(client, member) {
		if (!(await db.claim(`leave:${member.guild.id}:${member.id}:${Math.floor(Date.now() / 60e3)}`))) return;
		const config = await db.getConfig(member.guild.id);
		const l = config.leave;
		if (!l.enabled || !l.channel) return;
		const channel = member.guild.channels.cache.get(l.channel);
		if (!channel?.isTextBased()) return;
		const e = embed(COLORS.error)
			.setDescription(fillTemplate(l.message, member))
			.setThumbnail(member.user.displayAvatarURL({ extension: 'png', size: 256 }));
		await channel.send({ allowedMentions: { parse: [] }, embeds: [e] }).catch(() => {});
	},
};
