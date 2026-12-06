// Music player: yt-dlp (YouTube, SoundCloud, links) -> ffmpeg -> Opus -> voice channel
const { spawn } = require('node:child_process');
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
const { run } = require('./media');
const { embed, formatDuration, COLORS } = require('./util');

const queues = new Map();

// Find a track: links play directly; text searches YouTube, then SoundCloud if YouTube fails
async function resolve(query) {
	const isLink = /^https?:\/\//i.test(query);
	const targets = isLink ? [query] : [`ytsearch1:${query}`, `scsearch1:${query}`];
	let lastErr;
	for (const target of targets) {
		try {
			const out = await run('yt-dlp', [
				'--no-playlist', '--no-warnings', '--skip-download',
				'-f', 'bestaudio/best',
				'--print', '%(title)s\t%(webpage_url)s\t%(duration)s\t%(thumbnail)s',
				target,
			], { timeoutMs: 45e3 });
			const [title, url, duration, thumbnail] = out.trim().split('\n')[0].split('\t');
			if (url && url !== 'NA') {
				return { duration: Number(duration) || 0, thumbnail: thumbnail !== 'NA' ? thumbnail : null, title, url };
			}
		} catch (err) {
			lastErr = err;
		}
	}
	throw lastErr ?? new Error('Song not found.');
}

function createStream(track, volume) {
	const ytdlp = spawn('yt-dlp', ['--no-playlist', '--no-warnings', '-f', 'bestaudio/best', '-o', '-', track.url], { stdio: ['ignore', 'pipe', 'ignore'] });
	const ffmpeg = spawn('ffmpeg', [
		'-loglevel', 'error',
		'-i', 'pipe:0',
		'-af', `volume=${(volume / 100).toFixed(2)}`,
		'-vn', '-c:a', 'libopus', '-b:a', '128k', '-ar', '48000', '-ac', '2',
		'-f', 'ogg', 'pipe:1',
	], { stdio: ['pipe', 'pipe', 'ignore'] });
	ytdlp.stdout.pipe(ffmpeg.stdin).on('error', () => {});
	ffmpeg.stdin.on('error', () => {});
	return { procs: [ytdlp, ffmpeg], stream: ffmpeg.stdout };
}

function killProcs(q) {
	for (const p of q.procs ?? []) p.kill('SIGKILL');
	q.procs = [];
}

function nowPlayingEmbed(track) {
	const e = embed(COLORS.primary)
		.setTitle('🎵 Now playing')
		.setDescription(`[${track.title}](${track.url})`)
		.addFields(
			{ inline: true, name: 'Duration', value: track.duration ? formatDuration(track.duration * 1000) : 'Live' },
			{ inline: true, name: 'Requested by', value: `<@${track.requestedBy}>` },
		);
	if (track.thumbnail) e.setThumbnail(track.thumbnail);
	return e;
}

async function playNext(q) {
	// The queue was destroyed (stop/leave): do nothing
	if (queues.get(q.guildId) !== q) return;
	killProcs(q);
	if (q.loop === 'track' && q.current) {
		// replay the same song
	} else {
		if (q.loop === 'queue' && q.current) q.tracks.push(q.current);
		q.current = q.tracks.shift() ?? null;
	}
	if (!q.current) {
		q.idleTimer = setTimeout(() => destroy(q.guildId), 120e3);
		q.textChannel?.send({ embeds: [embed().setDescription('✅ Queue finished. I\'ll leave in 2 minutes if nothing else is added.')] }).catch(() => {});
		return;
	}
	clearTimeout(q.idleTimer);
	const { procs, stream } = createStream(q.current, q.volume);
	q.procs = procs;
	const resource = createAudioResource(stream, { inputType: StreamType.OggOpus });
	q.player.play(resource);
	q.textChannel?.send({ allowedMentions: { parse: [] }, embeds: [nowPlayingEmbed(q.current)] }).catch(() => {});
}

async function getQueue(ctx, voiceChannel) {
	let q = queues.get(ctx.guild.id);
	if (q) return q;
	// A TTS session uses the same voice connection slot: close it first
	require('./tts').leave(ctx.guild.id);

	const connection = joinVoiceChannel({
		adapterCreator: ctx.guild.voiceAdapterCreator,
		channelId: voiceChannel.id,
		guildId: ctx.guild.id,
		selfDeaf: true,
	});
	await entersState(connection, VoiceConnectionStatus.Ready, 20e3);

	const player = createAudioPlayer({ behaviors: { noSubscriber: NoSubscriberBehavior.Pause } });
	connection.subscribe(player);

	q = {
		connection,
		current: null,
		guildId: ctx.guild.id,
		loop: 'off',
		player,
		procs: [],
		textChannel: ctx.channel,
		tracks: [],
		volume: 80,
	};
	queues.set(ctx.guild.id, q);

	player.on(AudioPlayerStatus.Idle, () => playNext(q).catch(err => console.error('[music]', err)));
	player.on('error', err => {
		console.error('[music player]', err.message);
		q.textChannel?.send({ embeds: [embed(COLORS.error).setDescription('❌ That song failed, skipping to the next one.')] }).catch(() => {});
	});
	connection.on(VoiceConnectionStatus.Disconnected, async () => {
		try {
			// Reconnecting (moved channel) vs really disconnected
			await Promise.race([
				entersState(connection, VoiceConnectionStatus.Signalling, 5e3),
				entersState(connection, VoiceConnectionStatus.Connecting, 5e3),
			]);
		} catch {
			destroy(ctx.guild.id);
		}
	});
	return q;
}

function destroy(guildId) {
	const q = queues.get(guildId);
	if (!q) return;
	queues.delete(guildId);
	clearTimeout(q.idleTimer);
	killProcs(q);
	q.tracks = [];
	q.current = null;
	try {
		q.player.stop(true);
		q.connection.destroy();
	} catch {
		// already gone
	}
}

module.exports = {
	destroy,
	getQueue,
	nowPlayingEmbed,
	playNext,
	queues,
	resolve,
};
