// Detect every boost (also repeat boosts) from Discord's own "X just boosted" system message
const { MessageType } = require('discord.js');
const { announceBoost } = require('../lib/boostAnnounce');

const BOOST_TYPES = new Set([
	MessageType.GuildBoost,
	MessageType.GuildBoostTier1,
	MessageType.GuildBoostTier2,
	MessageType.GuildBoostTier3,
]);

module.exports = {
	name: 'messageCreate',
	async run(client, message) {
		if (!message.guild || !BOOST_TYPES.has(message.type)) return;
		const member = message.member ?? await message.guild.members.fetch(message.author.id).catch(() => null);
		if (member) await announceBoost(member, 'system message');
	},
};
