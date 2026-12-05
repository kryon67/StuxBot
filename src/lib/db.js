// Postgres storage: per-guild config (JSON), warnings and giveaways
const { Pool } = require('pg');

const pool = new Pool({
	connectionString: process.env.DATABASE_URL,
	ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
});

// Default settings for every server; anything saved overrides these
const DEFAULT_CONFIG = {
	automod: {
		antiInvite: false,
		antiLink: false,
		antiMention: false,
		antiSpam: false,
		badWords: [],
		enabled: false,
		maxMentions: 5,
	},
	autoroles: [],
	boost: {
		channel: null,
		color: '#F47FFF',
		enabled: false,
		message: '{user} just boosted **{server}**! 💜',
		title: 'New boost!',
		description: 'Thank you for supporting **{server}**! We now have **{boosts}** boosts.',
	},
	leave: {
		channel: null,
		enabled: false,
		message: '**{username}** left the server. We are now **{count}** members.',
	},
	logs: { channel: null },
	prefix: 'st',
	welcome: {
		background: null,
		card: true,
		channel: null,
		color: '#40E0D0',
		description: 'Welcome to **{server}**! We hope you enjoy your stay.\n\nYou are the **{count_ord}** member to join us!',
		dm: false,
		enabled: false,
		message: 'Welcome {user}! 👋',
		title: 'New member in the community!',
	},
};

const cache = new Map();

async function init() {
	await pool.query(`
		CREATE TABLE IF NOT EXISTS guild_config (
			guild_id TEXT PRIMARY KEY,
			data JSONB NOT NULL DEFAULT '{}'::jsonb
		);
		CREATE TABLE IF NOT EXISTS warnings (
			id SERIAL PRIMARY KEY,
			guild_id TEXT NOT NULL,
			user_id TEXT NOT NULL,
			mod_id TEXT NOT NULL,
			reason TEXT,
			created_at TIMESTAMPTZ NOT NULL DEFAULT now()
		);
		CREATE INDEX IF NOT EXISTS warnings_guild_user ON warnings (guild_id, user_id);
		CREATE TABLE IF NOT EXISTS giveaways (
			message_id TEXT PRIMARY KEY,
			guild_id TEXT NOT NULL,
			channel_id TEXT NOT NULL,
			host_id TEXT NOT NULL,
			prize TEXT NOT NULL,
			winners INT NOT NULL DEFAULT 1,
			ends_at TIMESTAMPTZ NOT NULL,
			entrants JSONB NOT NULL DEFAULT '[]'::jsonb,
			ended BOOLEAN NOT NULL DEFAULT false,
			winner_ids JSONB NOT NULL DEFAULT '[]'::jsonb
		);
		ALTER TABLE giveaways ADD COLUMN IF NOT EXISTS image TEXT;
	`);
}

// Deep merge so new default keys appear for servers saved before they existed
function merge(base, extra) {
	const out = Array.isArray(base) ? [...base] : { ...base };
	for (const [k, v] of Object.entries(extra || {})) {
		if (v && typeof v === 'object' && !Array.isArray(v) && base?.[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
			out[k] = merge(base[k], v);
		} else {
			out[k] = v;
		}
	}
	return out;
}

async function getConfig(guildId) {
	if (cache.has(guildId)) return cache.get(guildId);
	const { rows } = await pool.query('SELECT data FROM guild_config WHERE guild_id = $1', [guildId]);
	const config = merge(DEFAULT_CONFIG, rows[0]?.data ?? {});
	cache.set(guildId, config);
	return config;
}

// Save a partial change, e.g. updateConfig(id, { welcome: { channel: '123' } })
async function updateConfig(guildId, patch) {
	const current = await getConfig(guildId);
	const next = merge(current, patch);
	await pool.query(
		`INSERT INTO guild_config (guild_id, data) VALUES ($1, $2)
		 ON CONFLICT (guild_id) DO UPDATE SET data = EXCLUDED.data`,
		[guildId, next],
	);
	cache.set(guildId, next);
	return next;
}

module.exports = {
	DEFAULT_CONFIG,
	getConfig,
	init,
	pool,
	query: (text, params) => pool.query(text, params),
	updateConfig,
};
