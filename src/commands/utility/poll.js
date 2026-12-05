const { embed, fail } = require('../../lib/util');

const NUM = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'];

module.exports = {
	name: 'poll',
	description: 'Poll: question | option 1 | option 2 ... (no options = yes/no)',
	usage: 'Question? | Option 1 | Option 2',
	perms: ['ManageMessages'],
	options: [{ name: 'content', type: 'string', required: true, rest: true, description: 'Question | option 1 | option 2 ...' }],
	async run(ctx) {
		const [question, ...choices] = ctx.get('content').split('|').map(s => s.trim()).filter(Boolean);
		if (!question) return ctx.reply(fail('Write a question.'));
		if (choices.length > 9) return ctx.reply(fail('Max 9 options.'));
		const e = embed().setTitle(`📊 ${question}`).setAuthor({ iconURL: ctx.user.displayAvatarURL(), name: ctx.user.username });
		if (choices.length) e.setDescription(choices.map((c, i) => `${NUM[i]} ${c}`).join('\n'));
		const msg = await ctx.channel.send({ embeds: [e] });
		const emojis = choices.length ? NUM.slice(0, choices.length) : ['👍', '👎'];
		for (const em of emojis) await msg.react(em).catch(() => {});
		if (ctx.isSlash) return ctx.reply({ content: '✅ Poll created.' }, { ephemeral: true });
		return ctx.message.delete().catch(() => {});
	},
};
