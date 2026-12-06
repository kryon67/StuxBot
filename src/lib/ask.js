// Free AI answers with live data: Cloudflare Workers AI (Llama 3.3 70B) + free public APIs
// Flow: 1) the model picks which live tools it needs  2) we run them  3) the model answers with that data

const MODEL = process.env.CF_TEXT_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const UA = { 'User-Agent': 'StuxBot/1.0 (Discord bot)' };

let accountId = process.env.CF_ACCOUNT_ID || null;
async function getAccountId() {
	if (accountId) return accountId;
	const res = await fetch('https://api.cloudflare.com/client/v4/accounts', {
		headers: { Authorization: `Bearer ${process.env.CF_API_TOKEN}` },
	});
	const json = await res.json().catch(() => ({}));
	accountId = json.result?.[0]?.id ?? null;
	if (!accountId) throw new Error('missing CF_ACCOUNT_ID');
	return accountId;
}

// One chat call to Workers AI
async function chat(messages, maxTokens = 500) {
	const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${await getAccountId()}/ai/run/${MODEL}`, {
		body: JSON.stringify({ max_tokens: maxTokens, messages, temperature: 0.3 }),
		headers: { Authorization: `Bearer ${process.env.CF_API_TOKEN}`, 'Content-Type': 'application/json' },
		method: 'POST',
	});
	const json = await res.json().catch(() => ({}));
	if (!res.ok || json.success === false) {
		const msg = json.errors?.[0]?.message ?? `AI error ${res.status}`;
		if (/limit|quota|neurons|4006/i.test(msg)) throw new Error('the free daily AI limit was used up, try again tomorrow');
		throw new Error(msg.slice(0, 200));
	}
	const out = json.result?.response;
	return typeof out === 'string' ? out : JSON.stringify(out ?? '');
}

async function getJson(url) {
	const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(8000) });
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
	return res.json();
}

// ---------------------------------------------------------------------------
// Live data tools (all free, no keys)
// ---------------------------------------------------------------------------

async function findPlace(name) {
	const json = await getJson(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=es&name=${encodeURIComponent(name)}`);
	const p = json.results?.[0];
	if (!p) throw new Error(`place "${name}" not found`);
	return p;
}

const TOOLS = {
	// Local time in a city or country
	async time(arg) {
		const p = await findPlace(arg);
		const now = new Date();
		const fmt = new Intl.DateTimeFormat('es-MX', { dateStyle: 'full', timeStyle: 'short', timeZone: p.timezone });
		return { source: 'Open-Meteo', text: `${p.name}, ${p.country}: ${fmt.format(now)} (zona ${p.timezone})` };
	},

	// Current weather
	async weather(arg) {
		const p = await findPlace(arg);
		const w = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`);
		const c = w.current;
		return {
			source: 'Open-Meteo',
			text: `${p.name}, ${p.country}: ${c.temperature_2m}°C (sensación ${c.apparent_temperature}°C), humedad ${c.relative_humidity_2m}%, viento ${c.wind_speed_10m} km/h, código WMO ${c.weather_code}, máx ${w.daily.temperature_2m_max[0]}°C / mín ${w.daily.temperature_2m_min[0]}°C`,
		};
	},

	// Crypto price (symbol or name)
	async crypto(arg) {
		const s = await getJson(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(arg)}`);
		const lower = arg.toLowerCase();
		const coin = s.coins?.find(c => c.symbol?.toLowerCase() === lower) ?? s.coins?.[0];
		if (!coin) throw new Error(`coin "${arg}" not found`);
		const [m] = await getJson(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${coin.id}&price_change_percentage=1h,24h,7d,30d`);
		if (!m) throw new Error('no market data');
		const pct = v => (v == null ? '?' : `${v > 0 ? '+' : ''}${v.toFixed(2)}%`);
		return {
			source: 'CoinGecko',
			text: `${m.name} (${m.symbol.toUpperCase()}): $${m.current_price} USD. Cambio 1h ${pct(m.price_change_percentage_1h_in_currency)}, 24h ${pct(m.price_change_percentage_24h_in_currency)}, 7d ${pct(m.price_change_percentage_7d_in_currency)}, 30d ${pct(m.price_change_percentage_30d_in_currency)}. Máx 24h $${m.high_24h}, mín 24h $${m.low_24h}. Market cap #${m.market_cap_rank}. Actualizado ${m.last_updated}`,
		};
	},

	// Currency exchange, arg like "USD MXN"
	async fx(arg) {
		const [from = 'USD', to = 'MXN'] = arg.toUpperCase().match(/[A-Z]{3}/g) ?? [];
		const json = await getJson(`https://open.er-api.com/v6/latest/${from}`);
		const rate = json.rates?.[to];
		if (!rate) throw new Error(`no rate for ${from}->${to}`);
		return { source: 'ExchangeRate-API', text: `1 ${from} = ${rate} ${to} (actualizado ${json.time_last_update_utc})` };
	},

	// Latest news headlines
	async news(arg) {
		const res = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(arg)}&hl=es-419&gl=MX&ceid=MX:es-419`, { headers: UA, signal: AbortSignal.timeout(8000) });
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const xml = await res.text();
		const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 6).map(([, it]) => {
			const tag = t => (it.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1] ?? '').replace(/<!\[CDATA\[|\]\]>/g, '').trim();
			return `- ${tag('title')} (${tag('pubDate').slice(0, 16)})`;
		});
		if (!items.length) throw new Error('no news found');
		return { source: 'Google News', text: `Noticias recientes sobre "${arg}":\n${items.join('\n')}` };
	},

	// Encyclopedia facts (Spanish or English Wikipedia, following the question)
	async wiki(arg, lang = 'es') {
		const host = `https://${lang}.wikipedia.org`;
		const s = await getJson(`${host}/w/api.php?action=query&list=search&format=json&srlimit=1&srsearch=${encodeURIComponent(arg)}`);
		const title = s.query?.search?.[0]?.title;
		if (!title) throw new Error('nothing on Wikipedia');
		const sum = await getJson(`${host}/api/rest_v1/page/summary/${encodeURIComponent(title)}`);
		return { source: 'Wikipedia', text: `${sum.title}: ${(sum.extract || '').slice(0, 900)}` };
	},

	// Roblox game: live players, visits, last update, description
	async roblox(arg) {
		const q = encodeURIComponent(arg);
		const search = await getJson(`https://apis.roblox.com/search-api/omni-search?searchQuery=${q}&sessionId=stux${Date.now()}&pageType=all`);
		const games = (search.searchResults ?? [])
			.filter(g => /game/i.test(g.contentGroupType ?? ''))
			.flatMap(g => g.contents ?? [])
			.filter(c => c.universeId)
			.slice(0, 3);
		if (!games.length) throw new Error(`no Roblox game "${arg}"`);
		const info = await getJson(`https://games.roblox.com/v1/games?universeIds=${games.map(g => g.universeId).join(',')}`);
		const rows = (info.data ?? []).map(g =>
			`${g.name} (by ${g.creator?.name ?? '?'}): ${g.playing?.toLocaleString('en-US')} playing now, ${g.visits?.toLocaleString('en-US')} visits, ${g.favoritedCount?.toLocaleString('en-US')} favorites, max ${g.maxPlayers} per server, genre ${g.genre}, created ${g.created?.slice(0, 10)}, last updated ${g.updated?.slice(0, 10)}, link https://www.roblox.com/games/${g.rootPlaceId}\nDescription: ${(g.description || '').replace(/\s+/g, ' ').slice(0, 500)}`);
		return { source: 'Roblox', text: rows.join('\n\n') };
	},

	// Game wiki on Fandom (items, fruits, bosses, codes, mechanics). arg = "game | topic"
	async gamewiki(arg) {
		const [game, topicRaw] = arg.split('|').map(x => x.trim());
		const topic = topicRaw || game;
		const base = game.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
		const subs = [...new Set([base.replace(/\s+/g, ''), base.replace(/\s+/g, '-'), base.split(/\s+/)[0]])].filter(Boolean);
		for (const sub of subs) {
			const host = `https://${sub}.fandom.com`;
			try {
				const s = await getJson(`${host}/api.php?action=query&list=search&format=json&srlimit=1&srsearch=${encodeURIComponent(topic)}`);
				const title = s.query?.search?.[0]?.title;
				if (!title) continue;
				const page = await getJson(`${host}/api.php?action=parse&format=json&prop=text&redirects=1&page=${encodeURIComponent(title)}`);
				const html = page.parse?.text?.['*'] ?? '';
				const text = html
					.replace(/<(script|style|table|aside|figure)[\s\S]*?<\/\1>/gi, ' ')
					.replace(/<[^>]+>/g, ' ')
					.replace(/&#\d+;|&[a-z]+;/g, ' ')
					.replace(/\[edit[^\]]*\]/gi, '')
					.replace(/\s+/g, ' ')
					.trim();
				if (text.length < 40) continue;
				return { source: `${sub}.fandom.com`, text: `${title} (${host}/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}): ${text.slice(0, 1800)}` };
			} catch {
				// try the next guess
			}
		}
		throw new Error(`no Fandom wiki found for "${game}"`);
	},

	// General web search (DuckDuckGo results), falls back to Wikipedia
	async web(arg, lang = 'es') {
		try {
			const res = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(arg)}&kl=${lang === 'es' ? 'mx-es' : 'us-en'}`, {
				headers: { ...UA, 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' },
				signal: AbortSignal.timeout(8000),
			});
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const html = await res.text();
			const clean = t => t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, ' ').trim();
			const titles = [...html.matchAll(/class="result__a"[^>]*>([\s\S]*?)<\/a>/g)].map(m => clean(m[1]));
			const snippets = [...html.matchAll(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g)].map(m => clean(m[1]));
			const rows = snippets.slice(0, 6).map((sn, i) => `- ${titles[i] ?? ''}: ${sn}`);
			if (!rows.length) throw new Error('no results');
			return { source: 'Web', text: `Resultados de búsqueda para "${arg}":\n${rows.join('\n')}` };
		} catch (err) {
			return TOOLS.wiki(arg, lang).catch(() => { throw err; });
		}
	},
};

// ---------------------------------------------------------------------------
// Short memory per user + channel so follow-ups ("why did it drop?") work
// ---------------------------------------------------------------------------
const history = new Map(); // key -> { at, turns: [{ q, a }] }
const HISTORY_MS = 15 * 60e3;

function getHistory(key) {
	const h = history.get(key);
	if (!h || Date.now() - h.at > HISTORY_MS) return [];
	return h.turns;
}
function pushHistory(key, q, a, lang) {
	const turns = [...getHistory(key), { a: a.slice(0, 600), lang, q }].slice(-3);
	history.set(key, { at: Date.now(), turns });
}

// Spanish or English, from the words of the question (the command word is already removed)
const ES = /\b(que|qué|como|cómo|cuanto|cuánto|cuantos|cuántos|cuantas|cuántas|cual|cuál|por|para|porque|donde|dónde|cuando|cuándo|quien|quién|el|la|los|las|es|está|esta|son|tiene|tienen|de|del|en|un|una|y|hora|año|hoy|bajó|subió|dime|sabes|hay|precio|clima)\b/gi;
const EN = /\b(what|how|why|when|where|who|which|is|are|was|does|do|did|the|a|an|of|in|many|much|time|year|today|price|weather|tell|me|you|can|there|it|has|have)\b/gi;
function detectLang(text, fallback = 'es') {
	if (/[ñ¿¡áéíóú]/i.test(text)) return 'es';
	const es = (text.match(ES) || []).length;
	const en = (text.match(EN) || []).length;
	if (es === en) return fallback;
	return es > en ? 'es' : 'en';
}

const PLANNER = `You choose which live data tools are needed to answer a Discord user's question.
Tools (arg is a short search string):
- time: current local time/date in a place. arg = city or country ("Tijuana")
- weather: current weather. arg = city
- crypto: crypto price and % changes. arg = symbol or name ("ltc", "bitcoin")
- fx: currency exchange rate. arg = "FROM TO" ISO codes ("USD MXN")
- news: latest news headlines. arg = search terms (use for recent events, "why did X go up/down", current affairs)
- wiki: encyclopedia article summary. arg = topic
- roblox: a Roblox game's live stats (players now, visits, last update, description). arg = game name ("Blox Fruits")
- gamewiki: the game's Fandom wiki for items, fruits, weapons, bosses, codes, mechanics, characters. arg = "game | topic" ("Blox Fruits | Dragon fruit")
- web: search the internet for anything else (facts, numbers, people, games, products, how-to, recent things). arg = search query
Research instead of guessing: for any factual question (numbers, dates, names, "how many", "who is") use web or wiki to check it.
Use the conversation so far to resolve follow-ups (e.g. "why did it drop?" after a crypto question means news about that coin).
For "why did a price move" use both the price tool and news.
For video games (Roblox or any other): roblox for live stats, gamewiki for in-game things, news for updates/novedades. Use at most 3 tools. Use none only for math, jokes, opinions, writing tasks or casual chat.
Reply with ONLY JSON like {"tools":[{"name":"crypto","arg":"ltc"}]} or {"tools":[]}.`;

function parsePlan(text) {
	const m = text.match(/\{[\s\S]*\}/);
	if (!m) return [];
	try {
		const tools = JSON.parse(m[0]).tools;
		return Array.isArray(tools) ? tools.filter(t => TOOLS[t?.name] && t.arg).slice(0, 3) : [];
	} catch {
		return [];
	}
}

async function ask(question, key) {
	const past = getHistory(key);
	const lang = detectLang(question, past.at(-1)?.lang ?? 'es');
	const convo = past.flatMap(t => [{ content: t.q, role: 'user' }, { content: t.a, role: 'assistant' }]);

	// 1) plan
	let plan = [];
	try {
		plan = parsePlan(await chat([{ content: PLANNER, role: 'system' }, ...convo, { content: question, role: 'user' }], 120));
	} catch (err) {
		if (/limit/.test(err.message)) throw err;
	}

	// 2) run the tools
	const results = await Promise.all(plan.map(async t => {
		try {
			return await TOOLS[t.name](String(t.arg).slice(0, 80), lang);
		} catch (err) {
			return { source: null, text: `${t.name}("${t.arg}") failed: ${err.message}` };
		}
	}));
	const sources = [...new Set(results.map(r => r.source).filter(Boolean))];

	// 3) answer
	const now = new Date().toISOString();
	const system = `You are Stux, a helpful assistant in a Discord server. Current UTC time: ${now}.
IMPORTANT: reply ONLY in ${lang === 'es' ? 'Spanish (español), even if the data below is in English' : 'English, even if the data below is in Spanish'}. Be direct and short: 1-4 sentences or a few bullets, under 120 words. Use Discord markdown (bold for key numbers).
${results.length ? `Live data fetched just now (trust it over your own memory, never invent other numbers):\n${results.map(r => r.text).join('\n\n')}` : 'No live data was fetched; answer from general knowledge. If the question needs live data you do not have (prices, today\'s news), say you could not check it.'}
For "why did a price go up/down": give the actual % change, then the likely reasons from the headlines (say they are likely reasons, not certain). If there are no relevant headlines, mention the usual causes (overall crypto market, Bitcoin moves) without inventing specific events.`;
	const answer = (await chat([{ content: system, role: 'system' }, ...convo, { content: question, role: 'user' }], 450)).trim();
	pushHistory(key, question, answer, lang);
	return { answer, sources };
}

module.exports = { getAccountId, detectLang, ask, hasAI: () => !!process.env.CF_API_TOKEN };

// Startup check: log which live data sources are reachable from the server (no AI cost)
if (process.env.CF_API_TOKEN) {
	setTimeout(async () => {
		const checks = [['time', 'Tijuana'], ['crypto', 'ltc'], ['fx', 'USD MXN'], ['news', 'litecoin'], ['weather', 'Tijuana'], ['wiki', 'Cristóbal Colón'], ['web', 'cuantos huesos tiene un perro'], ['roblox', 'Blox Fruits'], ['gamewiki', 'Blox Fruits | Dragon']];
		const out = await Promise.all(checks.map(([n, a]) => TOOLS[n](a).then(r => `${n} ok (${r.source})`, err => `${n} FAILED (${err.message})`)));
		console.log(`[ask] live data: ${out.join(', ')}`);
	}, 5000);
}
