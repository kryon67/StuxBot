// Log deleted messages to the log channel
const { sendLog } = require('../lib/logs');

module.exports = {
	name: 'messageDelete',
	async run(client, message) {
		if (!message.guild || message.author?.bot || !message.content) return;
		await sendLog(message.guild, e => e
			.setTitle('🗑️ Mensaje borrado')
			.addFields(
				{ inline: true, name: 'Autor', value: `${message.author}` },
				{ inline: true, name: 'Canal', value: `${message.channel}` },
				{ name: 'Contenido', value: message.content.slice(0, 1000) },
			));
	},
};
