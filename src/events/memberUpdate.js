// Detect new server boosts
const db = require('../lib/db');
const { buildBoost } = require('../lib/welcome');

module.exports = {
	name: 'guildMemberUpdate',
	async run(client, oldMember, newMember) {
		const started = !oldMember.premiumSince && newMember.premiumSince;
		if (!started) return;
		const config = await db.getConfig(newMember.guild.id);
		const b = config.boost;
		if (!b.enabled || !b.channel) return;
		const channel = newMember.guild.channels.cache.get(b.channel);
		if (!channel?.isTextBased()) return;
		await channel.send(await buildBoost(newMember, b)).catch(err => console.error('[boost]', err.message));
	},
};
