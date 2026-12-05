// Auto moderation: invites, links, bad words, mass mentions and spam
const { PermissionsBitField } = require('discord.js');
const { modLog } = require('./logs');

const INVITE_RE = /(discord\.gg|discord(?:app)?\.com\/invite|dsc\.gg)\/[\w-]+/i;
const LINK_RE = /https?:\/\/\S+/i;

// userId:guildId -> recent message timestamps
const recent = new Map();

async function punish(message, reason, timeoutMs) {
	await message.delete().catch(() => {});
	const warn = await message.channel.send({
		allowedMentions: { users: [message.author.id] },
		content: `⚠️ ${message.author}, ${reason}`,
	}).catch(() => null);
	if (warn) setTimeout(() => warn.delete().catch(() => {}), 5000);
	if (timeoutMs && message.member?.moderatable) {
		await message.member.timeout(timeoutMs, `Automod: ${reason}`).catch(() => {});
	}
	modLog(message.guild, {
		action: 'Automod',
		extra: message.content ? message.content.slice(0, 1000) : undefined,
		moderator: message.client.user,
		reason,
		target: message.author,
	});
	return true;
}

// Returns true when the message was removed
async function check(message, config) {
	const am = config.automod;
	if (!am?.enabled) return false;
	// Staff are never filtered
	if (message.member?.permissions.has(PermissionsBitField.Flags.ManageMessages)) return false;

	const text = message.content ?? '';

	if (am.antiInvite && INVITE_RE.test(text)) return punish(message, 'no se permiten invitaciones de Discord.');
	if (am.antiLink && LINK_RE.test(text)) return punish(message, 'no se permiten links aquí.');

	if (am.badWords?.length) {
		const lower = text.toLowerCase();
		if (am.badWords.some(w => w && lower.includes(w.toLowerCase()))) return punish(message, 'esa palabra no está permitida.');
	}

	if (am.antiMention) {
		const count = message.mentions.users.size + message.mentions.roles.size;
		if (count >= (am.maxMentions || 5)) return punish(message, 'demasiadas menciones.', 5 * 60e3);
	}

	if (am.antiSpam) {
		// 6 messages in 5 seconds = spam
		const key = `${message.guild.id}:${message.author.id}`;
		const now = Date.now();
		const list = (recent.get(key) ?? []).filter(t => now - t < 5000);
		list.push(now);
		recent.set(key, list);
		if (list.length >= 6) {
			recent.delete(key);
			return punish(message, 'no hagas spam. Timeout de 5 minutos.', 5 * 60e3);
		}
	}

	return false;
}

// Keep the spam map small
setInterval(() => {
	const now = Date.now();
	for (const [k, v] of recent) if (!v.some(t => now - t < 5000)) recent.delete(k);
}, 60e3).unref();

module.exports = { check };
