// Video downloads with yt-dlp, shrunk with ffmpeg to fit Discord's upload limit
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Run a program without a shell (no command injection); resolves with stdout
function run(cmd, args, { timeoutMs = 180e3 } = {}) {
	return new Promise((resolve, reject) => {
		const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
		let out = '';
		let err = '';
		const timer = setTimeout(() => {
			p.kill('SIGKILL');
			reject(new Error('Tardó demasiado.'));
		}, timeoutMs);
		p.stdout.on('data', d => (out += d));
		p.stderr.on('data', d => (err += d));
		p.on('error', e => {
			clearTimeout(timer);
			reject(e);
		});
		p.on('close', code => {
			clearTimeout(timer);
			if (code === 0) resolve(out);
			else reject(new Error(cleanError(err) || `${cmd} salió con código ${code}`));
		});
	});
}

function cleanError(stderr) {
	const line = stderr.split('\n').reverse().find(l => /ERROR/i.test(l)) ?? stderr.split('\n').filter(Boolean).pop() ?? '';
	return line.replace(/^.*ERROR:\s*/i, '').slice(0, 300);
}

// Discord upload limit by boost tier (bytes), with some headroom
function uploadLimit(guild) {
	const mb = { 0: 10, 1: 10, 2: 50, 3: 100 }[guild?.premiumTier ?? 0] ?? 10;
	return Math.floor((mb - 0.6) * 1024 * 1024);
}

async function probeDuration(file) {
	const out = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file], { timeoutMs: 30e3 });
	return parseFloat(out) || 0;
}

// Re-encode to fit maxBytes; returns the new path or throws if impossible
async function shrink(file, maxBytes, dir) {
	const duration = await probeDuration(file);
	if (!duration) throw new Error('No pude leer la duración del video.');
	const totalKbps = (maxBytes * 8) / 1024 / duration * 0.92;
	const audioKbps = totalKbps > 400 ? 96 : 64;
	const videoKbps = Math.floor(totalKbps - audioKbps);
	if (videoKbps < 90) throw new Error('El video es muy largo para el límite de subida de este servidor.');
	const height = videoKbps > 1500 ? 720 : videoKbps > 700 ? 480 : 360;
	const outFile = path.join(dir, 'small.mp4');
	await run('ffmpeg', [
		'-y', '-i', file,
		'-vf', `scale=-2:'min(${height},ih)'`,
		'-c:v', 'libx264', '-preset', 'veryfast', '-b:v', `${videoKbps}k`, '-maxrate', `${videoKbps}k`, '-bufsize', `${videoKbps * 2}k`,
		'-c:a', 'aac', '-b:a', `${audioKbps}k`,
		'-movflags', '+faststart',
		outFile,
	], { timeoutMs: 300e3 });
	if (fs.statSync(outFile).size > maxBytes) throw new Error('No pude hacer el video lo bastante pequeño.');
	return outFile;
}

/**
 * Download a video from a link.
 * @returns {Promise<{file: string, title: string, dir: string}>}
 */
async function downloadVideo(url, guild) {
	const maxBytes = uploadLimit(guild);
	const maxMb = Math.floor(maxBytes / 1024 / 1024);
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stux-'));
	try {
		const out = await run('yt-dlp', [
			'--no-playlist',
			'--no-warnings',
			'--restrict-filenames',
			'--max-filesize', '400M',
			'-f', `b[filesize<${maxMb}M][ext=mp4]/bv*[filesize<${maxMb}M]+ba/bv*[height<=720][ext=mp4]+ba[ext=m4a]/bv*[height<=720]+ba/b[height<=720]/b`,
			'-S', 'vcodec:h264,res:720,ext:mp4:m4a',
			'--merge-output-format', 'mp4',
			'-o', path.join(dir, 'video.%(ext)s'),
			'--print', 'title',
			'--print', 'after_move:filepath',
			'--no-simulate',
			url,
		]);
		const lines = out.trim().split('\n');
		let file = lines.pop();
		const title = lines.pop() || 'Video';
		if (!file || !fs.existsSync(file)) throw new Error('No se descargó ningún archivo.');
		if (fs.statSync(file).size > maxBytes) file = await shrink(file, maxBytes, dir);
		return { dir, file, title };
	} catch (err) {
		cleanup(dir);
		throw err;
	}
}

function cleanup(dir) {
	if (dir) fs.rm(dir, { force: true, recursive: true }, () => {});
}

module.exports = {
	cleanup,
	downloadVideo,
	run,
};
