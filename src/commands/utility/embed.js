const { EmbedBuilder } = require('discord.js');
const { fail, isUrl, parseColor } = require('../../lib/util');

module.exports = {
	name: 'embed',
	description: 'Manda un embed: título | descripción | #color | imagen',
	usage: 'Título | Descripción | #40E0D0 | https://imagen.png',
	perms: ['ManageMessages'],
	options: [{ name: 'contenido', type: 'string', required: true, rest: true, description: 'Título | Descripción | #color | url de imagen' }],
	async run(ctx) {
		const [title, description, color, image] = ctx.get('contenido').split('|').map(s => s.trim());
		const e = new EmbedBuilder().setColor(parseColor(color) || '#40E0D0');
		if (title) e.setTitle(title.slice(0, 256));
		if (description) e.setDescription(description.replace(/\\n/g, '\n').slice(0, 4000));
		if (isUrl(image)) e.setImage(image);
		if (!title && !description) return ctx.reply(fail('Pon al menos un título o descripción.'));
		await ctx.channel.send({ embeds: [e] });
		if (ctx.isSlash) return ctx.reply({ content: '✅ Enviado.' }, { ephemeral: true });
		return ctx.message.delete().catch(() => {});
	},
};
