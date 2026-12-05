// Send the boost message once per boost (two detectors can fire for the same boost)
const db = require('./db');
const { buildBoost } = require('./welcome');

const recent = new Map(); // `${guild}:${user}` -> timestamp

async function announceBoost(member, source) {
	const key = `${member.guild.id}:${member.id}`;
	const now = Date.now();
	if (now - (recent.get(key) || 0) < 15000) return;
	recent.set(key, now);
	if (!(await db.claim(`boost:${key}:${Math.floor(now / 60e3)}`))) return;

	const b = (await db.getConfig(member.guild.id)).boost;
	if (!b.enabled || !b.channel) {
		console.log(`[boost] ${member.user.tag} boosted ${member.guild.name} but boost messages are off (st boost channel #channel)`);
		return;
	}
	const channel = member.guild.channels.cache.get(b.channel);
	if (!channel?.isTextBased()) {
		console.log(`[boost] saved boost channel ${b.channel} no longer exists`);
		return;
	}
	await channel.send(await buildBoost(member, b))
		.then(() => console.log(`[boost] announced ${member.user.tag} (${source})`))
		.catch(err => console.error('[boost]', err.message));
}

module.exports = { announceBoost };
