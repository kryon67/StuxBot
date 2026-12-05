// Log edited messages to the log channel
const { sendLog } = require('../lib/logs');

module.exports = {
	name: 'messageUpdate',
	async run(client, before, after) {
		if (!after.guild || after.author?.bot) return;
		if (!before.content || before.content === after.content) return;
		await sendLog(after.guild, e => e
			.setTitle('✏️ Message edited')
			.setURL(after.url)
			.addFields(
				{ inline: true, name: 'Author', value: `${after.author}` },
				{ inline: true, name: 'Channel', value: `${after.channel}` },
				{ name: 'Before', value: before.content.slice(0, 1000) },
				{ name: 'After', value: (after.content || '—').slice(0, 1000) },
			));
	},
};
