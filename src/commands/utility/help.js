const { embed, fail, LOGO } = require('../../lib/util');

const CATEGORY_NAMES = {
	config: '⚙️ Configuración',
	giveaway: '🎉 Giveaways',
	media: '📥 Descargas',
	moderation: '🛡️ Moderación',
	music: '🎵 Música',
	utility: '🧰 Utilidad',
};

module.exports = {
	name: 'help',
	aliases: ['ayuda', 'commands', 'comandos'],
	description: 'Lista de comandos o ayuda de uno',
	usage: '[comando]',
	options: [{ name: 'comando', type: 'string', description: 'Nombre del comando' }],
	async run(ctx) {
		const p = ctx.prefix;
		const name = ctx.get('comando')?.toLowerCase();
		if (name) {
			const c = ctx.client.commands.get(name) ?? ctx.client.commands.get(ctx.client.aliases.get(name));
			if (!c) return ctx.reply(fail('Ese comando no existe.'));
			const e = embed()
				.setTitle(`${p} ${c.name}`)
				.setDescription(c.description)
				.addFields({ name: 'Uso', value: `\`${p} ${c.name} ${c.usage ?? ''}\`\n\`/${c.name}\`` });
			if (c.aliases?.length) e.addFields({ name: 'Alias', value: c.aliases.map(a => `\`${a}\``).join(', ') });
			if (c.perms?.length) e.addFields({ name: 'Permiso', value: c.perms.join(', ') });
			if (c.extra) e.addFields({ name: 'Más', value: c.extra });
			return ctx.reply({ embeds: [e] });
		}

		const e = embed()
			.setAuthor({ iconURL: LOGO, name: 'Stux Bot' })
			.setDescription(`Prefijo: **${p}** (ej. \`${p} ban @usuario\`) o usa **/**.\nMás info de un comando: \`${p} help <comando>\``);
		const byCat = {};
		for (const c of ctx.client.commands.values()) (byCat[c.category] ??= []).push(`\`${c.name}\``);
		for (const [cat, title] of Object.entries(CATEGORY_NAMES)) {
			if (byCat[cat]) e.addFields({ name: title, value: byCat[cat].join(' ') });
		}
		return ctx.reply({ embeds: [e] });
	},
};
