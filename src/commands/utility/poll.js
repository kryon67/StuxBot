const { embed, fail } = require('../../lib/util');

const NUM = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'];

module.exports = {
	name: 'poll',
	aliases: ['encuesta'],
	description: 'Encuesta: pregunta | opción 1 | opción 2 ... (sin opciones = sí/no)',
	usage: '¿Pregunta? | Opción 1 | Opción 2',
	perms: ['ManageMessages'],
	options: [{ name: 'contenido', type: 'string', required: true, rest: true, description: 'Pregunta | opción 1 | opción 2 ...' }],
	async run(ctx) {
		const [question, ...choices] = ctx.get('contenido').split('|').map(s => s.trim()).filter(Boolean);
		if (!question) return ctx.reply(fail('Escribe una pregunta.'));
		if (choices.length > 9) return ctx.reply(fail('Máximo 9 opciones.'));
		const e = embed().setTitle(`📊 ${question}`).setAuthor({ iconURL: ctx.user.displayAvatarURL(), name: ctx.user.username });
		if (choices.length) e.setDescription(choices.map((c, i) => `${NUM[i]} ${c}`).join('\n'));
		const msg = await ctx.channel.send({ embeds: [e] });
		const emojis = choices.length ? NUM.slice(0, choices.length) : ['👍', '👎'];
		for (const em of emojis) await msg.react(em).catch(() => {});
		if (ctx.isSlash) return ctx.reply({ content: '✅ Encuesta creada.' }, { ephemeral: true });
		return ctx.message.delete().catch(() => {});
	},
};
