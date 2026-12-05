const { embed } = require('../../lib/util');

module.exports = {
	name: 'roleinfo',
	aliases: ['ri'],
	description: 'Info about a role',
	usage: '@role',
	options: [{ name: 'role', type: 'role', required: true, description: 'Role' }],
	async run(ctx) {
		const r = ctx.get('role');
		const e = embed(r.color || undefined)
			.setTitle(r.name)
			.addFields(
				{ inline: true, name: 'ID', value: r.id },
				{ inline: true, name: 'Color', value: r.hexColor },
				{ inline: true, name: 'Members', value: `${r.members.size}` },
				{ inline: true, name: 'Position', value: `${r.position}` },
				{ inline: true, name: 'Shown separately', value: r.hoist ? 'Yes' : 'No' },
				{ inline: true, name: 'Created', value: `<t:${Math.floor(r.createdTimestamp / 1000)}:R>` },
			);
		return ctx.reply({ embeds: [e] });
	},
};
