const { PermissionsBitField } = require('discord.js');
const { embed, fail, LOGO } = require('../../lib/util');

const CATEGORY_NAMES = {
	moderation: '🛡️ Moderation',
	config: '⚙️ Setup',
	server: '😀 Emojis & Stickers',
	utility: '🧰 Utility',
	fun: '😂 Fun',
	giveaway: '🎉 Giveaways',
	media: '📥 Downloads',
	music: '🎵 Music',
};

module.exports = {
	name: 'help',
	aliases: ['commands', 'h'],
	description: 'List all commands or get help for one',
	usage: '[command]',
	options: [{ name: 'command', type: 'string', description: 'Command name' }],
	async run(ctx) {
		const p = ctx.prefix;
		const name = ctx.get('command')?.toLowerCase();
		if (name) {
			const c = ctx.client.commands.get(name) ?? ctx.client.commands.get(ctx.client.aliases.get(name));
			if (!c) return ctx.reply(fail('That command doesn\'t exist.'));
			const e = embed()
				.setTitle(`${p} ${c.name}`)
				.setDescription(c.description)
				.addFields({ name: 'Usage', value: `\`${p} ${c.name} ${c.usage ?? ''}\`${c.slash === false ? '\n(prefix only)' : `\n\`/${c.name}\``}` });
			if (c.aliases?.length) e.addFields({ name: 'Aliases', value: c.aliases.map(a => `\`${a}\``).join(', ') });
			if (c.perms?.length) e.addFields({ name: 'Permission', value: c.perms.join(', ') });
			if (c.extra) e.addFields({ name: 'More', value: c.extra });
			return ctx.reply({ embeds: [e] });
		}

		const e = embed()
			.setAuthor({ iconURL: LOGO, name: 'Stux Bot' })
			.setDescription(`Prefix: **${p}** (e.g. \`${p} ban @user\`) or use **/**.\nHelp for one command: \`${p} help <command>\``);
		// Only list what this member can actually use (staff commands stay hidden from members)
		const perms = ctx.member?.permissions;
		const canUse = c => !c.perms?.length || (perms && c.perms.every(p => perms.has(PermissionsBitField.Flags[p] ?? p)));
		const byCat = {};
		for (const c of ctx.client.commands.values()) if (canUse(c)) (byCat[c.category] ??= []).push(`\`${c.name}\``);
		for (const [cat, title] of Object.entries(CATEGORY_NAMES)) {
			if (byCat[cat]) e.addFields({ name: title, value: byCat[cat].join(' ') });
		}
		return ctx.reply({ embeds: [e] });
	},
};
