// Text to speech: Google Translate voices (free, no key) -> mp3 -> voice channel or file
const { Readable } = require('node:stream');
const {
	AudioPlayerStatus,
	createAudioPlayer,
	createAudioResource,
	entersState,
	joinVoiceChannel,
	NoSubscriberBehavior,
	StreamType,
	VoiceConnectionStatus,
} = require('@discordjs/voice');
const { detectLang, getAccountId } = require('./ask');

// Languages the user can pick: code -> name
const LANGS = {
	en: 'English', es: 'Spanish', fr: 'French', de: 'German', pt: 'Portuguese', it: 'Italian',
	ja: 'Japanese', ko: 'Korean', 'zh-CN': 'Chinese', ru: 'Russian', ar: 'Arabic', hi: 'Hindi',
	tr: 'Turkish', nl: 'Dutch', pl: 'Polish', id: 'Indonesian', vi: 'Vietnamese', th: 'Thai',
	sv: 'Swedish', uk: 'Ukrainian', el: 'Greek', ro: 'Romanian', cs: 'Czech',
};

// Accepts "es", "Spanish", "español"... returns the code or null
function parseLang(input) {
	if (!input) return null;
	const v = String(input).trim().toLowerCase();
	const alias = { espanol: 'es', 'español': 'es', ingles: 'en', 'inglés': 'en', chinese: 'zh-CN', zh: 'zh-CN', jp: 'ja' };
	if (alias[v]) return alias[v];
	for (const [code, name] of Object.entries(LANGS)) {
		if (code.toLowerCase() === v || name.toLowerCase() === v) return code;
	}
	return null;
}

// Clean chat text so it reads well out loud
function clean(text, message) {
	let t = String(text ?? '');
	if (message?.guild) {
		t = t.replace(/<@!?(\d+)>/g, (_, id) => message.guild.members.cache.get(id)?.displayName ?? 'someone');
		t = t.replace(/<#(\d+)>/g, (_, id) => message.guild.channels.cache.get(id)?.name ?? 'channel');
		t = t.replace(/<@&(\d+)>/g, (_, id) => message.guild.roles.cache.get(id)?.name ?? 'role');
	}
	return t
		.replace(/<a?:(\w+):\d+>/g, '$1')
		.replace(/https?:\/\/\S+/g, 'link')
		.replace(/[*_~`|>]/g, '')
		.replace(/\s+/g, ' ')
		.trim();
}

// Google accepts about 200 characters per request: split on words
function chunks(text, max = 190) {
	const out = [];
	let cur = '';
	for (const word of text.split(' ')) {
		if ((cur + ' ' + word).trim().length > max) {
			if (cur) out.push(cur);
			cur = word.slice(0, max);
		} else {
			cur = (cur + ' ' + word).trim();
		}
	}
	if (cur) out.push(cur);
	return out;
}

async function synth(text, lang) {
	const parts = chunks(text).slice(0, 4);
	const buffers = [];
	for (const q of parts) {
		const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(q)}`;
		const res = await fetch(url, {
			headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36' },
			signal: AbortSignal.timeout(15e3),
		});
		if (!res.ok) throw new Error(`voice service answered ${res.status}`);
		buffers.push(Buffer.from(await res.arrayBuffer()));
	}
	if (!buffers.length) throw new Error('nothing to say');
	return Buffer.concat(buffers);
}

// Discord locale ("pt-BR", "es-419", "en-US") -> TTS language code or null
function fromLocale(locale) {
	if (!locale) return null;
	if (/^zh/i.test(locale)) return 'zh-CN';
	const base = String(locale).split('-')[0].toLowerCase();
	return LANGS[base] ? base : null;
}

// Language to use for a person, in order:
// 1) the one they chose (st tts config), 2) their Discord account language
// (seen on any slash command), 3) a guess from the text
function langFor(config, userId, text) {
	return config.tts?.users?.[userId]
		|| fromLocale(config.tts?.locales?.[userId])
		|| (detectLang ? detectLang(text) : 'en')
		|| 'en';
}

// Remember the account language of whoever uses a slash command
const seenLocale = new Map();
async function noteLocale(db, guildId, userId, locale) {
	const lang = fromLocale(locale);
	if (!lang || seenLocale.get(userId) === lang) return;
	seenLocale.set(userId, lang);
	try {
		await db.updateConfig(guildId, { tts: { locales: { [userId]: lang } } });
	} catch (err) {
		console.error('[tts locale]', err.message);
	}
}

// ---- Voice sessions (st join) ----
const sessions = new Map(); // guildId -> { connection, player, channelId, queue, busy }

function pump(s) {
	if (s.busy || !s.queue.length) return;
	s.busy = true;
	const { text, lang } = s.queue.shift();
	synth(text, lang)
		.then(buf => {
			s.player.play(createAudioResource(Readable.from(buf), { inputType: StreamType.Arbitrary }));
		})
		.catch(err => {
			console.error('[tts]', err.message);
			s.busy = false;
			pump(s);
		});
}

async function join(guild, voiceChannel) {
	const old = sessions.get(guild.id);
	if (old) leave(guild.id);
	const connection = joinVoiceChannel({
		adapterCreator: guild.voiceAdapterCreator,
		channelId: voiceChannel.id,
		guildId: guild.id,
		selfDeaf: true,
	});
	await entersState(connection, VoiceConnectionStatus.Ready, 20e3);
	const player = createAudioPlayer({ behaviors: { noSubscriber: NoSubscriberBehavior.Pause } });
	connection.subscribe(player);
	const s = { busy: false, channelId: voiceChannel.id, connection, player, queue: [] };
	sessions.set(guild.id, s);
	player.on(AudioPlayerStatus.Idle, () => { s.busy = false; pump(s); });
	player.on('error', err => { console.error('[tts player]', err.message); s.busy = false; pump(s); });
	connection.on(VoiceConnectionStatus.Disconnected, async () => {
		try {
			await Promise.race([
				entersState(connection, VoiceConnectionStatus.Signalling, 5e3),
				entersState(connection, VoiceConnectionStatus.Connecting, 5e3),
			]);
		} catch {
			leave(guild.id);
		}
	});
	return s;
}

function leave(guildId) {
	const s = sessions.get(guildId);
	if (!s) return false;
	sessions.delete(guildId);
	try {
		s.player.stop(true);
		s.connection.destroy();
	} catch {
		// already gone
	}
	return true;
}

function speak(guildId, text, lang) {
	const s = sessions.get(guildId);
	if (!s) return;
	if (s.queue.length >= 8) s.queue.shift();
	s.queue.push({ lang, text });
	pump(s);
}

// Read the text in an image (or describe it if there is none) with Cloudflare vision
async function readImage(url, langName) {
	const sharp = require('sharp');
	const res = await fetch(url, { signal: AbortSignal.timeout(15e3) });
	if (!res.ok) throw new Error(`couldn't download the image (${res.status})`);
	const jpg = await sharp(Buffer.from(await res.arrayBuffer()), { animated: false })
		.resize(896, 896, { fit: 'inside', withoutEnlargement: true })
		.jpeg({ quality: 82 })
		.toBuffer();
	const out = await fetch(`https://api.cloudflare.com/client/v4/accounts/${await getAccountId()}/ai/run/@cf/llava-hf/llava-1.5-7b-hf`, {
		body: JSON.stringify({
			image: [...jpg],
			max_tokens: 300,
			prompt: `Read all the text written in this image, exactly as it appears. If there is no text, describe the image in one short sentence in ${langName}. Answer with only that, nothing else.`,
		}),
		headers: { Authorization: `Bearer ${process.env.CF_API_TOKEN}`, 'Content-Type': 'application/json' },
		method: 'POST',
		signal: AbortSignal.timeout(45e3),
	});
	const json = await out.json().catch(() => ({}));
	const text = json.result?.description ?? json.result?.response;
	if (!out.ok || !text) throw new Error(json.errors?.[0]?.message ?? 'the AI could not read the image');
	return String(text).trim();
}

module.exports = { readImage, LANGS, noteLocale, clean, join, langFor, leave, parseLang, sessions, speak, synth };
