// Log edited messages to the log channel
const { sendLog } = require('../lib/logs');

module.exports = {
	name: 'messageUpdate',
	async run(client, before, after) {
		if (!after.guild || after.author?.bot) return;
		if (!before.content || before.content === after.content) return;
		await sendLog(after.guild, e => e
			.setTitle('✏️ Mensaje editado')
			.setURL(after.url)
			.addFields(
				{ inline: true, name: 'Autor', value: `${after.author}` },
				{ inline: true, name: 'Canal', value: `${after.channel}` },
				{ name: 'Antes', value: before.content.slice(0, 1000) },
				{ name: 'Después', value: (after.content || '—').slice(0, 1000) },
			));
	},
};
