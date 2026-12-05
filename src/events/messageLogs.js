// Log deleted messages to the log channel
const { sendLog } = require('../lib/logs');

module.exports = {
	name: 'messageDelete',
	async run(client, message) {
		if (!message.guild || message.author?.bot || !message.content) return;
		await sendLog(message.guild, e => e
			.setTitle('🗑️ Message deleted')
			.addFields(
				{ inline: true, name: 'Author', value: `${message.author}` },
				{ inline: true, name: 'Channel', value: `${message.channel}` },
				{ name: 'Content', value: message.content.slice(0, 1000) },
			));
	},
};
