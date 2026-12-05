const { info } = require('../../lib/util');

module.exports = {
	name: 'ping',
	description: 'Bot latency',
	options: [],
	async run(ctx) {
		return ctx.reply(info(`🏓 Pong! **${Math.round(ctx.client.ws.ping)}ms**`));
	},
};
