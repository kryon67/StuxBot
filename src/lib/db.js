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

// Old Spanish defaults that servers saved before the bot went English; swap them on load
const OLD_DEFAULTS = {
	boost: {
		description: ['Gracias por apoyar a **{server}**. Ahora tenemos **{boosts}** boosts.'],
		message: ['{user} acaba de boostear **{server}**! 💜'],
		title: ['¡Nuevo boost!'],
	},
	leave: {
		message: ['**{username}** salió del servidor. Ahora somos **{count}**.'],
	},
	welcome: {
		description: [],
		message: [],
		title: [],
	},
};

// Returns true if anything was translated
function translateOld(config) {
	let changed = false;
	for (const [section, fields] of Object.entries(OLD_DEFAULTS)) {
		for (const [key, olds] of Object.entries(fields)) {
			const value = config[section]?.[key];
			if (typeof value !== 'string') continue;
			// Exact old default, or anything still written in Spanish-only words
			if (olds.includes(value) || /acaba de|bienvenid|salió del|gracias por|ahora (somos|tenemos)|¡nuevo/i.test(value)) {
				config[section][key] = DEFAULT_CONFIG[section][key];
				changed = true;
			}
		}
	}
	return changed;
}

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
		CREATE TABLE IF NOT EXISTS handled_events (
			key TEXT PRIMARY KEY,
			at TIMESTAMPTZ NOT NULL DEFAULT now()
		);
	`);
	// Forget old entries every 10 minutes
	setInterval(() => {
		pool.query("DELETE FROM handled_events WHERE at < now() - interval '1 hour'").catch(() => {});
	}, 10 * 60e3).unref();
}

// Only one bot process handles each event: while Railway swaps deployments two copies run
// for a moment, and both would reply. The first one to claim the key wins.
async function claim(key) {
	try {
		const { rowCount } = await pool.query('INSERT INTO handled_events (key) VALUES ($1) ON CONFLICT DO NOTHING', [key]);
		return rowCount === 1;
	} catch {
		return true; // database trouble: better to answer than stay silent
	}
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
	if (rows[0] && translateOld(config)) {
		await pool.query('UPDATE guild_config SET data = $2 WHERE guild_id = $1', [guildId, config]);
	}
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
	claim,
	DEFAULT_CONFIG,
	getConfig,
	init,
	pool,
	query: (text, params) => pool.query(text, params),
	updateConfig,
};
