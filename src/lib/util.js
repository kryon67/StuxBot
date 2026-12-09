// Shared helpers: brand colours, embeds, durations, templates
const { EmbedBuilder } = require('discord.js');

const COLORS = {
	error: 0xFF5A6E,
	primary: 0x40E0D0,
	purple: 0x9B6BFF,
	success: 0x34E880,
	warn: 0xFFC14D,
};

const ASSETS = 'https://raw.githubusercontent.com/kryon67/StuxBot/main/assets';
const LOGO = `${ASSETS}/StuxLogo.png`;

function embed(color = COLORS.primary) {
	return new EmbedBuilder().setColor(color).setFooter({ iconURL: LOGO, text: 'Stux Bot' });
}

const ok = text => ({ embeds: [embed(COLORS.success).setDescription(`✅ ${text}`)] });
const fail = text => ({ embeds: [embed(COLORS.error).setDescription(`❌ ${text}`)] });
const info = text => ({ embeds: [embed(COLORS.primary).setDescription(text)] });

// "10m", "2h", "1d", "1h30m", "45s", "2w", "1mo" (30 days), "1y" (365 days) -> milliseconds (null if invalid)
function parseDuration(input) {
	if (!input) return null;
	const re = /(\d+)\s*(seg|s|mo|min|m|hr|h|d|w|y)/gi;
	const unit = { d: 864e5, h: 36e5, hr: 36e5, m: 6e4, min: 6e4, s: 1e3, seg: 1e3, w: 6048e5, mo: 2592e6, y: 31536e6 };
	let total = 0;
	let match;
	let matched = '';
	while ((match = re.exec(input)) !== null) {
		total += Number(match[1]) * unit[match[2].toLowerCase()];
		matched += match[0];
	}
	if (!total || matched.replace(/\s/g, '').length !== input.replace(/\s/g, '').length) return null;
	return total;
}

function formatDuration(ms) {
	const parts = [];
	const d = Math.floor(ms / 864e5);
	const h = Math.floor(ms % 864e5 / 36e5);
	const m = Math.floor(ms % 36e5 / 6e4);
	const s = Math.floor(ms % 6e4 / 1e3);
	if (d) parts.push(`${d}d`);
	if (h) parts.push(`${h}h`);
	if (m) parts.push(`${m}m`);
	if (s && !d) parts.push(`${s}s`);
	return parts.join(' ') || '0s';
}

// 1 -> 1st, 2 -> 2nd, 73796 -> 73796th
function ordinal(n) {
	const v = n % 100;
	const suffix = (v >= 11 && v <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th');
	return `${n}${suffix}`;
}

// Fill {user}, {username}, {server}, {count}, {count_ord}, {boosts}
function fillTemplate(text, member) {
	if (!text) return text;
	const guild = member.guild;
	return text
		.replace(/\{user\}/g, `<@${member.id}>`)
		.replace(/\{username\}/g, member.user.username)
		.replace(/\{tag\}/g, member.user.tag)
		.replace(/\{server\}/g, guild.name)
		.replace(/\{count\}/g, String(guild.memberCount))
		.replace(/\{count_ord\}/g, ordinal(guild.memberCount))
		.replace(/\{boosts\}/g, String(guild.premiumSubscriptionCount ?? 0))
		.replace(/\\n/g, '\n');
}

function parseColor(input) {
	if (!input) return null;
	let c = input.trim();
	if (!c.startsWith('#')) c = '#' + c;
	return /^#[0-9a-fA-F]{6}$/.test(c) ? c.toUpperCase() : null;
}

const isUrl = s => /^https?:\/\/\S+$/i.test(s ?? '');

module.exports = {
	ASSETS,
	COLORS,
	embed,
	fail,
	fillTemplate,
	formatDuration,
	info,
	isUrl,
	LOGO,
	ok,
	ordinal,
	parseColor,
	parseDuration,
};
