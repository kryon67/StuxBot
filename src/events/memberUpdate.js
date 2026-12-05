// Detect a member's first boost (premiumSince goes from empty to a date)
const { announceBoost } = require('../lib/boostAnnounce');

module.exports = {
	name: 'guildMemberUpdate',
	async run(client, oldMember, newMember) {
		const since = newMember.premiumSinceTimestamp;
		// Old member data unknown (not cached): count it only if the boost started just now
		const started = oldMember.partial
			? since && Date.now() - since < 60000
			: !oldMember.premiumSince && newMember.premiumSince;
		if (!started) return;
		await announceBoost(newMember, 'member update');
	},
};
