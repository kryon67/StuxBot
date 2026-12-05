const { embed } = require('../../lib/util');

const ANSWERS = [
	'Yes.', 'No.', 'Definitely.', 'No way.', 'Maybe.', 'Ask again later.',
	'Without a doubt.', 'Don\'t count on it.', 'Most likely.', 'Very doubtful.',
	'It is certain.', 'Better not tell you now.',
];

module.exports = {
	name: '8ball',
	description: 'Ask the magic 8-ball a question',
	usage: '<question>',
	options: [{ name: 'question', type: 'string', required: true, rest: true, description: 'Your question' }],
	async run(ctx) {
		const a = ANSWERS[Math.floor(Math.random() * ANSWERS.length)];
		return ctx.reply({ embeds: [embed().setDescription(`🎱 **${ctx.get('question').slice(0, 200)}**\n${a}`)] });
	},
};
