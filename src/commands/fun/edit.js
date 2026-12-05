const { AttachmentBuilder } = require('discord.js');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const { findImage } = require('../../lib/image');
const { fail, info } = require('../../lib/util');

// AI image editing. Free: Cloudflare Workers AI (FLUX.2 klein). Paid option: Google Gemini.
const CF_MODEL = process.env.CF_IMAGE_MODEL || '@cf/black-forest-labs/flux-2-klein-4b';
const hasCloudflare = () => !!process.env.CF_API_TOKEN;

// The account ID is optional: if it's missing, ask Cloudflare which account the token belongs to
let accountId = process.env.CF_ACCOUNT_ID || null;
async function getAccountId() {
	if (accountId) return accountId;
	const res = await fetch('https://api.cloudflare.com/client/v4/accounts', {
		headers: { Authorization: `Bearer ${process.env.CF_API_TOKEN}` },
	});
	const json = await res.json().catch(() => ({}));
	accountId = json.result?.[0]?.id ?? null;
	if (!accountId) throw new Error('couldn\'t find the Cloudflare account, add CF_ACCOUNT_ID in Railway');
	return accountId;
}
if (process.env.CF_API_TOKEN) {
	getAccountId()
		.then(() => console.log('[edit] Cloudflare AI ready'))
		.catch(err => console.error('[edit]', err.message));
}

// Cloudflare wants input images under 512x512; output keeps the same shape, up to 1024
async function cloudflareEdit(imageUrl, prompt) {
	const res = await fetch(imageUrl);
	if (!res.ok) throw new Error('couldn\'t download the image');
	const img = await loadImage(Buffer.from(await res.arrayBuffer()));
	const fit = max => {
		const k = Math.min(1, max / Math.max(img.width, img.height));
		// Sizes in steps of 16 keep the model happy
		return [Math.max(64, Math.floor((img.width * k) / 16) * 16), Math.max(64, Math.floor((img.height * k) / 16) * 16)];
	};
	const [iw, ih] = fit(512);
	const canvas = createCanvas(iw, ih);
	canvas.getContext('2d').drawImage(img, 0, 0, iw, ih);
	const [ow, oh] = fit(1024);

	const form = new FormData();
	form.append('prompt', prompt);
	form.append('input_image_0', new Blob([canvas.toBuffer('image/png')], { type: 'image/png' }), 'input.png');
	form.append('width', String(Math.max(ow, 256)));
	form.append('height', String(Math.max(oh, 256)));

	const api = await fetch(`https://api.cloudflare.com/client/v4/accounts/${await getAccountId()}/ai/run/${CF_MODEL}`, {
		body: form,
		headers: { Authorization: `Bearer ${process.env.CF_API_TOKEN}` },
		method: 'POST',
	});
	const json = await api.json().catch(() => ({}));
	if (!api.ok || !json.result?.image) {
		const msg = json.errors?.[0]?.message ?? `AI error ${api.status}`;
		if (/limit|quota|neurons|4006/i.test(msg)) throw new Error('the free daily limit was used up, try again tomorrow');
		throw new Error(msg.slice(0, 300));
	}
	return { buffer: Buffer.from(json.result.image, 'base64'), ext: 'png' };
}

const MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image';
const COOLDOWN = 20e3;
const lastUse = new Map();

async function geminiEdit(imageUrl, prompt) {
	const res = await fetch(imageUrl);
	if (!res.ok) throw new Error('couldn\'t download the image');
	const mimeType = (res.headers.get('content-type') || 'image/png').split(';')[0];
	const data = Buffer.from(await res.arrayBuffer()).toString('base64');

	const api = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
		body: JSON.stringify({
			contents: [{ parts: [{ text: prompt }, { inlineData: { data, mimeType } }] }],
			generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
		}),
		headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
		method: 'POST',
	});
	const json = await api.json().catch(() => ({}));
	if (!api.ok) throw new Error(json.error?.message?.slice(0, 300) || `AI error ${api.status}`);

	const parts = json.candidates?.[0]?.content?.parts ?? [];
	const img = parts.find(p => p.inlineData?.data || p.inline_data?.data);
	if (!img) {
		const text = parts.map(p => p.text).filter(Boolean).join(' ').slice(0, 300);
		const why = json.promptFeedback?.blockReason || json.candidates?.[0]?.finishReason;
		throw new Error(text || (why ? `blocked (${why})` : 'the AI didn\'t return an image'));
	}
	const out = img.inlineData ?? img.inline_data;
	const ext = (out.mimeType ?? out.mime_type ?? 'image/png').split('/')[1].replace('jpeg', 'jpg');
	return { buffer: Buffer.from(out.data, 'base64'), ext };
}

module.exports = {
	name: 'edit',
	aliases: ['aiedit'],
	description: 'Edit an image with AI: say what to change (hair, shirt, background, style...)',
	usage: '<what to change>   (attach, reply to, or use the last image)',
	extra: [
		'`st edit change the hair to blue`',
		'`st edit give him a red shirt and make it night time`',
		'Image: attach one, reply to a message with one, or it uses the last image in the channel.',
	].join('\n'),
	options: [
		{ name: 'prompt', type: 'string', required: true, rest: true, description: 'What to change in the image' },
		{ name: 'image', type: 'attachment', description: 'Image (default: last image in the channel)' },
	],
	async run(ctx) {
		if (!hasCloudflare() && !process.env.GEMINI_API_KEY) return ctx.reply(fail('AI editing isn\'t set up yet (missing CF_API_TOKEN).'));
		const wait = (lastUse.get(ctx.user.id) ?? 0) + COOLDOWN - Date.now();
		if (wait > 0) return ctx.reply(fail(`Wait ${Math.ceil(wait / 1000)}s before editing again.`));

		const prompt = ctx.get('prompt').slice(0, 1000);
		const url = await findImage(ctx, ctx.get('image'));
		if (!url) return ctx.reply(fail('I couldn\'t find an image. Attach one or reply to one.'));

		lastUse.set(ctx.user.id, Date.now());
		await ctx.defer();
		await ctx.reply(info('🎨 Editing with AI...'));
		try {
			const { buffer, ext } = hasCloudflare() ? await cloudflareEdit(url, prompt) : await geminiEdit(url, prompt);
			const file = new AttachmentBuilder(buffer, { name: `edit.${ext}` });
			return ctx.reply({ content: `🎨 **${prompt.slice(0, 150)}**\nRequested by ${ctx.user}`, embeds: [], files: [file] });
		} catch (err) {
			return ctx.reply(fail(`Couldn't edit the image: ${err.message}`));
		}
	},
};
