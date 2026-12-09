const riddles = require('../../lib/riddles');

module.exports = {
	name: 'riddle',
	description: 'Post a riddle with an Answer button (first correct answer wins)',
	usage: '<riddle> | <answer> [#channel]',
	extra: 'Separate the riddle and the answer with "|" (without it, the last word is the answer, e.g. "st riddle Nose 67"). Put a #channel at the very end to post it there.',
	perms: ['ManageMessages'],
	options: [
		{ name: 'riddle', type: 'string', rest: true, required: true, description: 'The riddle the bot will post' },
		{ name: 'answer', type: 'string', description: 'The correct answer' },
		{ name: 'channel', type: 'channel', description: 'Channel to post it in (default: this one)' },
	],
	async run(ctx) {
		let text = (ctx.get('riddle') ?? '').toString();
		let answer = ctx.get('answer') ?? null;
		let target = ctx.get('channel') ?? null;

		if (!ctx.isSlash) {
			// The #channel goes last (also accepted first)
			const m = text.match(/(?:^|\s)<#(\d{17,20})>\s*$/) ?? text.match(/^\s*<#(\d{17,20})>(?:\s|$)/);
			const ch = m && ctx.guild.channels.cache.get(m[1]);
			if (ch) {
				target = ch;
				text = text.replace(m[0], ' ').trim();
			}
			// "riddle | answer", or the last word is the answer
			const bar = text.lastIndexOf('|');
			if (bar !== -1) {
				answer = text.slice(bar + 1).trim();
				text = text.slice(0, bar).trim();
			} else {
				const w = text.match(/^([\s\S]*\S)\s+(\S+)$/);
				if (w) {
					text = w[1].trim();
					answer = w[2];
				}
			}
		}
		text = text.trim().slice(0, 900);
		answer = (answer ?? '').toString().trim().slice(0, 100);
		if (!text || !answer) {
			return ctx.reply({ content: '❌ Use: `riddle <riddle> | <answer>` (and optionally a #channel at the end).' }, { ephemeral: true });
		}

		target = target ?? ctx.channel;
		const need = ['ViewChannel', 'SendMessages', 'EmbedLinks'];
		if (!target.isTextBased?.()) return ctx.reply({ content: '❌ I can only post in text channels.' }, { ephemeral: true });
		if (!target.permissionsFor(ctx.member)?.has(['ViewChannel', 'SendMessages'])) {
			return ctx.reply({ content: '❌ You can\'t send messages in that channel.' }, { ephemeral: true });
		}
		if (!target.permissionsFor(ctx.guild.members.me)?.has(need)) {
			return ctx.reply({ content: '❌ I need View Channel, Send Messages and Embed Links there.' }, { ephemeral: true });
		}

		await riddles.post(target, { riddle: text, answer, userId: ctx.user.id });
		if (ctx.isSlash) return ctx.reply({ content: `✅ Riddle posted${target.id === ctx.channel.id ? '' : ` in <#${target.id}>`}.` }, { ephemeral: true });
		await ctx.message.delete().catch(() => {});
	},
};
