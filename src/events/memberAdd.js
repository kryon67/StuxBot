// New member: autoroles + welcome message
const db = require('../lib/db');
const { buildWelcome } = require('../lib/welcome');

module.exports = {
	name: 'guildMemberAdd',
	async run(client, member) {
		if (!(await db.claim(`join:${member.guild.id}:${member.id}:${Math.floor(Date.now() / 60e3)}`))) return;
		const config = await db.getConfig(member.guild.id);

		// Autoroles (skip ones the bot can't give)
		for (const roleId of config.autoroles ?? []) {
			const role = member.guild.roles.cache.get(roleId);
			if (role && role.editable) await member.roles.add(role, 'Autorole').catch(() => {});
		}

		const w = config.welcome;
		if (!w.enabled) return;
		const payload = await buildWelcome(member, w);
		if (w.channel) {
			const channel = member.guild.channels.cache.get(w.channel);
			if (channel?.isTextBased()) await channel.send(payload).catch(err => console.error('[welcome]', err.message));
		}
		if (w.dm) await member.send(payload).catch(() => {});
	},
};
