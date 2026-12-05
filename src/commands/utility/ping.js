const { info } = require('../../lib/util');

module.exports = {
	name: 'ping',
	description: 'Latencia del bot',
	options: [],
	async run(ctx) {
		return ctx.reply(info(`🏓 Pong! **${Math.round(ctx.client.ws.ping)}ms**`));
	},
};
