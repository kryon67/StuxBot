const { info } = require('../../lib/util');

module.exports = {
	name: 'coinflip',
	aliases: ['flip', 'coin'],
	description: 'Flip a coin',
	options: [],
	async run(ctx) {
		return ctx.reply(info(`🪙 **${Math.random() < 0.5 ? 'Heads' : 'Tails'}**!`));
	},
};
