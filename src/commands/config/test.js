const db = require('../../lib/db');
const { buildWelcome } = require('../../lib/welcome');
const { fail } = require('../../lib/util');

module.exports = {
	name: 'test',
	description: 'Fake member join: preview the welcome message with you as the new member',
	perms: ['ManageGuild'],
	slash: false,
	options: [],
	async run(ctx) {
		const w = (await db.getConfig(ctx.guild.id)).welcome;
		const channel = (w.channel && ctx.guild.channels.cache.get(w.channel)) || ctx.channel;
		try {
			await channel.send(await buildWelcome(ctx.member, w));
		} catch (err) {
			return ctx.reply(fail(`Couldn't send the test: ${err.message}`));
		}
		if (channel.id !== ctx.channel.id) return ctx.reply({ content: `✅ Test welcome sent in ${channel}.` });
		if (!w.enabled) return ctx.reply({ content: `ℹ️ This was a test. Welcome messages are off, turn them on with \`${ctx.prefix} welcome channel #channel\`.` });
	},
};
