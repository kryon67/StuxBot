// Welcome / leave / boost image card (like Koya's welcomer): banner, round avatar, text
const fs = require('node:fs');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');

// Register a bold font from the system (installed in the Dockerfile)
const FONT_PATHS = [
	'/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
	'/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf',
];
for (const p of FONT_PATHS) {
	if (fs.existsSync(p)) {
		GlobalFonts.registerFromPath(p, 'StuxBold');
		break;
	}
}
// Color emoji font so emojis like 💜 draw instead of a box
const EMOJI_PATH = '/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf';
if (fs.existsSync(EMOJI_PATH)) GlobalFonts.registerFromPath(EMOJI_PATH, 'StuxEmoji');

const W = 1100;
const H = 360;

// Default Stux background: dark teal -> purple gradient with stars and an orbit
function drawDefaultBackground(ctx) {
	const g = ctx.createLinearGradient(0, 0, W, H);
	g.addColorStop(0, '#0B1A1C');
	g.addColorStop(0.5, '#132A30');
	g.addColorStop(1, '#2A1E45');
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, W, H);

	// Soft glows
	const glow = (x, y, r, color) => {
		const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
		rg.addColorStop(0, color);
		rg.addColorStop(1, 'rgba(0,0,0,0)');
		ctx.fillStyle = rg;
		ctx.fillRect(0, 0, W, H);
	};
	glow(220, 80, 320, 'rgba(64,224,208,0.25)');
	glow(950, 300, 360, 'rgba(155,107,255,0.28)');

	// Stars (fixed seed so every card looks the same)
	let seed = 7;
	const rand = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
	for (let i = 0; i < 90; i++) {
		ctx.globalAlpha = 0.25 + rand() * 0.6;
		ctx.fillStyle = '#FFFFFF';
		ctx.beginPath();
		ctx.arc(rand() * W, rand() * H, rand() * 1.6 + 0.3, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.globalAlpha = 1;

	// Orbit ring
	ctx.save();
	ctx.translate(W * 0.62, H * 0.52);
	ctx.rotate(-0.18);
	const og = ctx.createLinearGradient(-420, 0, 420, 0);
	og.addColorStop(0, 'rgba(155,107,255,0.15)');
	og.addColorStop(1, 'rgba(64,224,208,0.55)');
	ctx.strokeStyle = og;
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.ellipse(0, 0, 420, 120, 0, 0, Math.PI * 2);
	ctx.stroke();
	ctx.restore();
}

// Fit text into a width by shrinking the font
function fitText(ctx, text, maxWidth, size) {
	let s = size;
	do {
		ctx.font = `${s}px StuxBold, StuxEmoji, sans-serif`;
		if (ctx.measureText(text).width <= maxWidth) break;
		s -= 2;
	} while (s > 14);
	return s;
}

/**
 * @param {object} o
 * @param {string} o.avatarUrl
 * @param {string} o.title     big line, e.g. "Welcome username"
 * @param {string} o.subtitle  small line, e.g. "to Server, you are the 10th member!"
 * @param {string} [o.background] image URL
 * @param {string} [o.accent]  hex colour for the avatar ring and border
 */
async function makeCard({ avatarUrl, title, subtitle, background, accent = '#40E0D0' }) {
	const canvas = createCanvas(W, H);
	const ctx = canvas.getContext('2d');

	// Rounded clip for the whole card
	const radius = 36;
	ctx.beginPath();
	ctx.roundRect(0, 0, W, H, radius);
	ctx.clip();

	let drewBg = false;
	if (background) {
		try {
			const bg = await loadImage(background);
			// Cover the card
			const scale = Math.max(W / bg.width, H / bg.height);
			const bw = bg.width * scale;
			const bh = bg.height * scale;
			ctx.drawImage(bg, (W - bw) / 2, (H - bh) / 2, bw, bh);
			ctx.fillStyle = 'rgba(0,0,0,0.35)';
			ctx.fillRect(0, 0, W, H);
			drewBg = true;
		} catch {
			// Bad URL: fall back to the default background
		}
	}
	if (!drewBg) drawDefaultBackground(ctx);

	// Card border
	ctx.lineWidth = 10;
	ctx.strokeStyle = accent;
	ctx.beginPath();
	ctx.roundRect(5, 5, W - 10, H - 10, radius - 4);
	ctx.stroke();

	// Avatar with a glowing ring
	const cx = 190;
	const cy = H / 2;
	const r = 115;
	ctx.save();
	ctx.shadowColor = accent;
	ctx.shadowBlur = 30;
	ctx.fillStyle = accent;
	ctx.beginPath();
	ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
	try {
		const avatar = await loadImage(avatarUrl);
		ctx.save();
		ctx.beginPath();
		ctx.arc(cx, cy, r, 0, Math.PI * 2);
		ctx.clip();
		ctx.drawImage(avatar, cx - r, cy - r, r * 2, r * 2);
		ctx.restore();
	} catch {
		ctx.fillStyle = '#1B2B30';
		ctx.beginPath();
		ctx.arc(cx, cy, r, 0, Math.PI * 2);
		ctx.fill();
	}

	// Text
	const textX = 360;
	const maxW = W - textX - 50;
	ctx.fillStyle = '#FFFFFF';
	ctx.textBaseline = 'middle';
	ctx.shadowColor = 'rgba(0,0,0,0.6)';
	ctx.shadowBlur = 8;
	fitText(ctx, title, maxW, 58);
	ctx.fillText(title, textX, cy - 30);
	ctx.fillStyle = '#D7F7F3';
	fitText(ctx, subtitle, maxW, 30);
	ctx.fillText(subtitle, textX, cy + 34);
	ctx.shadowBlur = 0;

	return canvas.toBuffer('image/png');
}

module.exports = { makeCard };
