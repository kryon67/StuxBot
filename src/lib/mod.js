// Moderation helpers: role hierarchy checks and DM notices
const { embed, COLORS } = require('./util');

// Returns an error message, or null when the moderator may act on the target
function canAct(ctx, target, action) {
	if (!target) return 'I couldn\'t find that user in the server.';
	if (target.id === ctx.user.id) return `You can't ${action} yourself.`;
	if (target.id === ctx.client.user.id) return 'I can\'t do that to myself.';
	if (target.id === ctx.guild.ownerId) return 'You can\'t do that to the server owner.';
	const isOwner = ctx.user.id === ctx.guild.ownerId;
	if (!isOwner && target.roles.highest.position >= ctx.member.roles.highest.position) {
		return 'That member has a role equal to or higher than yours.';
	}
	return null;
}

async function notify(user, guild, action, reason) {
	const e = embed(COLORS.warn)
		.setTitle(`You received a ${action}`)
		.setDescription(`**Server:** ${guild.name}\n**Reason:** ${reason || 'No reason'}`);
	await user.send({ embeds: [e] }).catch(() => {});
}

module.exports = { canAct, notify };
