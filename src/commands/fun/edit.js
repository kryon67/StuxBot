const { AttachmentBuilder } = require('discord.js');
const { findImage } = require('../../lib/image');
const { fail, info } = require('../../lib/util');

// AI image editing with Google Gemini ("Nano Banana")
const MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image';
const COOLDOWN = 20e3;
const lastUse = new Map();

async function aiEdit(imageUrl, prompt) {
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
		if (!process.env.GEMINI_API_KEY) return ctx.reply(fail('AI editing isn\'t set up yet (missing GEMINI_API_KEY).'));
		const wait = (lastUse.get(ctx.user.id) ?? 0) + COOLDOWN - Date.now();
		if (wait > 0) return ctx.reply(fail(`Wait ${Math.ceil(wait / 1000)}s before editing again.`));

		const prompt = ctx.get('prompt').slice(0, 1000);
		const url = await findImage(ctx, ctx.get('image'));
		if (!url) return ctx.reply(fail('I couldn\'t find an image. Attach one or reply to one.'));

		lastUse.set(ctx.user.id, Date.now());
		await ctx.defer();
		await ctx.reply(info('🎨 Editing with AI...'));
		try {
			const { buffer, ext } = await aiEdit(url, prompt);
			const file = new AttachmentBuilder(buffer, { name: `edit.${ext}` });
			return ctx.reply({ content: `🎨 **${prompt.slice(0, 150)}**\nRequested by ${ctx.user}`, embeds: [], files: [file] });
		} catch (err) {
			return ctx.reply(fail(`Couldn't edit the image: ${err.message}`));
		}
	},
};
