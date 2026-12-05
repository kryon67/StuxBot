// Send moderation and server events to the configured log channel
const db = require('./db');
const { embed, COLORS } = require('./util');

async function sendLog(guild, build) {
	try {
		const config = await db.getConfig(guild.id);
		if (!config.logs.channel) return;
		const channel = guild.channels.cache.get(config.logs.channel);
		if (!channel?.isTextBased()) return;
		const e = build(embed(COLORS.purple)).setTimestamp();
		await channel.send({ allowedMentions: { parse: [] }, embeds: [e] });
	} catch (err) {
		console.error('[logs]', err.message);
	}
}

// Shortcut for moderation actions
function modLog(guild, { action, target, moderator, reason, extra }) {
	return sendLog(guild, e => {
		e.setTitle(`🛡️ ${action}`)
			.addFields(
				{ inline: true, name: 'Usuario', value: target ? `${target} (\`${target.id}\`)` : '—' },
				{ inline: true, name: 'Moderador', value: moderator ? `${moderator}` : '—' },
				{ name: 'Razón', value: reason || 'Sin razón' },
			);
		if (extra) e.addFields({ name: 'Detalles', value: extra });
		return e;
	});
}

module.exports = { modLog, sendLog };
