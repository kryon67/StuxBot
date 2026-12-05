const { embed } = require('../../lib/util');

module.exports = {
	name: 'membercount',
	aliases: ['members', 'mc'],
	description: 'How many members the server has',
	options: [],
	async run(ctx) {
		const g = ctx.guild;
		const bots = g.members.cache.filter(m => m.user.bot).size;
		return ctx.reply({
			embeds: [embed().setTitle(g.name).setDescription(`👥 **${g.memberCount}** members\n🤖 ${bots} bots (cached)\n💜 ${g.premiumSubscriptionCount ?? 0} boosts`)],
		});
	},
};
