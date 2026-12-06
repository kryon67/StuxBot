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
const { detectLang } = require('./ask');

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

// Language to use for a person: their saved one, else guess from the text
function langFor(config, userId, text) {
	return config.tts?.users?.[userId] || (detectLang ? detectLang(text) : 'en') || 'en';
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

module.exports = { LANGS, clean, join, langFor, leave, parseLang, sessions, speak, synth };
