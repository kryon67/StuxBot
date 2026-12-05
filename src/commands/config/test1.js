const db = require('../../lib/db');
const { buildBoost } = require('../../lib/welcome');
const { fail } = require('../../lib/util');

module.exports = {
	name: 'test1',
	description: 'Fake boost: preview the boost message with you as the booster',
	perms: ['ManageGuild'],
	slash: false,
	options: [],
	async run(ctx) {
		const b = (await db.getConfig(ctx.guild.id)).boost;
		const channel = (b.channel && ctx.guild.channels.cache.get(b.channel)) || ctx.channel;
		try {
			await channel.send(await buildBoost(ctx.member, b));
		} catch (err) {
			return ctx.reply(fail(`Couldn't send the test: ${err.message}`));
		}
		if (channel.id !== ctx.channel.id) return ctx.reply({ content: `✅ Test boost sent in ${channel}.` });
		if (!b.enabled) return ctx.reply({ content: `ℹ️ This was a test. Boost messages are off, turn them on with \`${ctx.prefix} boost channel #channel\`.` });
	},
};
