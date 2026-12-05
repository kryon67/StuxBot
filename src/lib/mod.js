// Moderation helpers: role hierarchy checks and DM notices
const { embed, COLORS } = require('./util');

// Returns an error message, or null when the moderator may act on the target
function canAct(ctx, target, action) {
	if (!target) return 'No encontré a ese usuario en el servidor.';
	if (target.id === ctx.user.id) return `No te puedes ${action} a ti mismo.`;
	if (target.id === ctx.client.user.id) return 'No me puedo hacer eso a mí mismo.';
	if (target.id === ctx.guild.ownerId) return 'No se puede con el dueño del servidor.';
	const isOwner = ctx.user.id === ctx.guild.ownerId;
	if (!isOwner && target.roles.highest.position >= ctx.member.roles.highest.position) {
		return 'Esa persona tiene un rol igual o más alto que el tuyo.';
	}
	return null;
}

async function notify(user, guild, action, reason) {
	const e = embed(COLORS.warn)
		.setTitle(`Has recibido un ${action}`)
		.setDescription(`**Servidor:** ${guild.name}\n**Razón:** ${reason || 'Sin razón'}`);
	await user.send({ embeds: [e] }).catch(() => {});
}

module.exports = { canAct, notify };
