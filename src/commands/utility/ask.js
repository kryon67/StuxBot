const { ask, hasAI } = require('../../lib/ask');
const { embed, fail } = require('../../lib/util');

const COOLDOWN = 5e3;
const lastUse = new Map();

module.exports = {
	name: 'ask',
	aliases: ['ai', 'question'],
	description: 'Ask the AI anything (live time, weather, crypto, dollar and news)',
	usage: '<question>   (or just: st <question>)',
	extra: [
		'`st what time is it in Tijuana`',
		'`st how much is LTC` then `st why did it drop?`',
		'`st how much is the dollar in pesos`',
		'Free: uses the Cloudflare AI daily allowance.',
	].join('\n'),
	options: [
		{ name: 'question', type: 'string', required: true, rest: true, description: 'Your question' },
	],
	async run(ctx) {
		if (!hasAI()) return ctx.reply(fail('The AI isn\'t set up yet (missing CF_API_TOKEN).'));
		const wait = (lastUse.get(ctx.user.id) ?? 0) + COOLDOWN - Date.now();
		if (wait > 0) return ctx.reply(fail(`Wait ${Math.ceil(wait / 1000)}s before asking again.`));
		lastUse.set(ctx.user.id, Date.now());

		const question = ctx.get('question').slice(0, 500);
		await ctx.defer();
		try {
			const { answer, sources } = await ask(question, `${ctx.channel.id}:${ctx.user.id}`);
			const e = embed()
				.setAuthor({ iconURL: ctx.user.displayAvatarURL(), name: question.slice(0, 250) })
				.setDescription(answer.slice(0, 4000) || '...');
			if (sources.length) e.setFooter({ text: `Live data: ${sources.join(' · ')}` });
			return ctx.reply({ embeds: [e] });
		} catch (err) {
			return ctx.reply(fail(`Couldn't answer: ${err.message}`));
		}
	},
};
