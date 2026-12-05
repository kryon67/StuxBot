const { PermissionFlagsBits: P } = require('discord.js');
const { embed, fail, COLORS } = require('../../lib/util');

// Presets matched by keywords; rank decides the order (higher = above)
const PRESETS = [
	{ color: '#FFD166', hoist: true, keys: ['owner', 'dueño', 'dueno', 'founder', 'fundador', 'ceo'], perms: [P.Administrator], rank: 100 },
	{ color: '#FF5A6E', hoist: true, keys: ['admin', 'administrador', 'administrator'], perms: [P.Administrator], rank: 90 },
	{ color: '#9B6BFF', hoist: true, keys: ['dev', 'developer', 'developers', 'desarrollador', 'programador', 'scripter'], perms: [P.ManageMessages, P.ManageChannels, P.ManageWebhooks, P.ManageThreads, P.ModerateMembers, P.MentionEveryone], rank: 80 },
	{ color: '#34E880', hoist: true, keys: ['mod', 'moderador', 'moderator', 'mods'], perms: [P.KickMembers, P.BanMembers, P.ModerateMembers, P.ManageMessages, P.ManageNicknames, P.ManageThreads, P.MuteMembers, P.MoveMembers, P.ViewAuditLog], rank: 70 },
	{ color: '#40E0D0', hoist: true, keys: ['staff', 'soporte', 'support', 'helper', 'ayudante', 'trial'], perms: [P.ManageMessages, P.ModerateMembers, P.ManageThreads], rank: 60 },
	{ color: '#F47FFF', hoist: true, keys: ['booster', 'boost', 'vip', 'premium'], perms: [], rank: 40 },
	{ color: '#5865F2', hoist: false, keys: ['bot', 'bots'], perms: [], rank: 30 },
	{ color: '#B9BBBE', hoist: false, keys: ['miembro', 'miembros', 'member', 'members', 'usuario', 'verificado', 'verified'], perms: [], rank: 10 },
];
const DEFAULT_SET = ['Owner', 'Admin', 'Developer', 'Moderador', 'Staff', 'VIP', 'Miembro'];

function presetFor(name) {
	const n = name.toLowerCase();
	return PRESETS.find(p => p.keys.some(k => n === k || n.includes(k))) ?? { color: null, hoist: false, perms: [], rank: 20 };
}

module.exports = {
	name: 'createroles',
	aliases: ['roles', 'crearroles'],
	description: 'Crea roles con permisos y colores y los ordena (ej. Miembro Developers Admin)',
	usage: '[Nombre1 Nombre2 ...]  (vacío = Owner Admin Developer Moderador Staff VIP Miembro)',
	perms: ['Administrator'],
	extra: 'Detecta: owner, admin, developer, moderador, staff, vip/booster, bots, miembro. Usa comillas para nombres con espacio: "Head Admin"',
	options: [{ name: 'roles', type: 'string', rest: true, description: 'Nombres separados por espacio, ej. Miembro Developers Admin' }],
	async run(ctx) {
		const raw = ctx.get('roles');
		// Allow "quoted names" with spaces
		const names = raw
			? [...raw.matchAll(/"([^"]+)"|(\S+)/g)].map(m => (m[1] ?? m[2]).trim()).filter(Boolean)
			: DEFAULT_SET;
		if (names.length > 20) return ctx.reply(fail('Máximo 20 roles a la vez.'));

		await ctx.defer();
		const me = ctx.guild.members.me;
		const top = me.roles.highest.position;
		const created = [];
		const skipped = [];

		// Create from highest rank to lowest so the final order is correct
		const plan = names.map(name => ({ name, ...presetFor(name) })).sort((a, b) => b.rank - a.rank);
		for (const p of plan) {
			const existing = ctx.guild.roles.cache.find(r => r.name.toLowerCase() === p.name.toLowerCase());
			if (existing) {
				skipped.push(existing);
				continue;
			}
			// The bot can't give permissions it doesn't have
			const perms = p.perms.filter(x => me.permissions.has(x));
			const role = await ctx.guild.roles.create({
				color: p.color ?? undefined,
				hoist: p.hoist,
				mentionable: false,
				name: p.name,
				permissions: perms,
				reason: `createroles por ${ctx.user.tag}`,
			});
			created.push({ rank: p.rank, role });
		}

		// Stack the new roles right under the bot's highest role, highest rank on top
		if (created.length) {
			const positions = created
				.sort((a, b) => b.rank - a.rank)
				.map((c, i) => ({ position: Math.max(1, top - 1 - i), role: c.role.id }));
			await ctx.guild.roles.setPositions(positions).catch(err => console.error('[createroles] order', err.message));
		}

		const e = embed(COLORS.success).setTitle('Roles listos');
		if (created.length) e.addFields({ name: `Creados (${created.length})`, value: created.map(c => `${c.role}`).join('\n') });
		if (skipped.length) e.addFields({ name: 'Ya existían', value: skipped.map(r => `${r}`).join('\n') });
		e.setDescription('Ordenados de más poder a menos. Los permisos de Administrador solo se ponen si yo los tengo.');
		return ctx.reply({ embeds: [e] });
	},
};
