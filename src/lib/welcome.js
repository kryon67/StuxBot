// Build the welcome / leave / boost messages from the saved config
const { AttachmentBuilder, EmbedBuilder } = require('discord.js');
const { makeCard } = require('./card');
const { fillTemplate, ordinal, LOGO } = require('./util');

async function buildWelcome(member, cfg) {
	const e = new EmbedBuilder()
		.setColor(cfg.color || '#40E0D0')
		.setTitle(fillTemplate(cfg.title, member) || null)
		.setDescription(fillTemplate(cfg.description, member) || null)
		.setThumbnail(member.user.displayAvatarURL({ extension: 'png', size: 256 }))
		.setFooter({ iconURL: LOGO, text: member.guild.name })
		.setTimestamp();

	const payload = {
		allowedMentions: { users: [member.id] },
		content: fillTemplate(cfg.message, member) || undefined,
		embeds: [e],
	};

	if (cfg.card) {
		const buffer = await makeCard({
			accent: cfg.color || '#40E0D0',
			avatarUrl: member.user.displayAvatarURL({ extension: 'png', size: 512 }),
			background: cfg.background,
			subtitle: `to ${member.guild.name}, you are the ${ordinal(member.guild.memberCount)} member!`,
			title: `Welcome ${member.user.username}`,
		});
		payload.files = [new AttachmentBuilder(buffer, { name: 'welcome.png' })];
		e.setImage('attachment://welcome.png');
	}
	return payload;
}

async function buildBoost(member, cfg) {
	const e = new EmbedBuilder()
		.setColor(cfg.color || '#F47FFF')
		.setTitle(fillTemplate(cfg.title, member) || null)
		.setDescription(fillTemplate(cfg.description, member) || null)
		.setThumbnail(member.user.displayAvatarURL({ extension: 'png', size: 256 }))
		.setFooter({ iconURL: LOGO, text: member.guild.name })
		.setTimestamp();
	const buffer = await makeCard({
		accent: cfg.color || '#F47FFF',
		avatarUrl: member.user.displayAvatarURL({ extension: 'png', size: 512 }),
		subtitle: `boosted ${member.guild.name}! 💜`,
		title: `Thank you ${member.user.username}`,
	});
	e.setImage('attachment://boost.png');
	return {
		allowedMentions: { users: [member.id] },
		content: fillTemplate(cfg.message, member) || undefined,
		embeds: [e],
		files: [new AttachmentBuilder(buffer, { name: 'boost.png' })],
	};
}

module.exports = { buildBoost, buildWelcome };
