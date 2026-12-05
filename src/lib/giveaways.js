// Giveaways: button entry, optional image, timed end, reroll
const {
	ActionRowBuilder,
	ButtonBuilder,
	ButtonStyle,
} = require('discord.js');
const db = require('./db');
const { embed, COLORS } = require('./util');

function buildMessage(g, { ended = false, winners = [] } = {}) {
	const ends = Math.floor(new Date(g.ends_at).getTime() / 1000);
	const count = (g.entrants ?? []).length;
	const e = embed(ended ? COLORS.purple : COLORS.primary)
		.setTitle(`🎉 ${g.prize}`)
		.setDescription(ended
			? `**Winner${winners.length === 1 ? '' : 's'}:** ${winners.length ? winners.map(id => `<@${id}>`).join(', ') : 'Nobody joined 😢'}\nHosted by <@${g.host_id}>`
			: `Press **🎉** to join!\nEnds: <t:${ends}:R> (<t:${ends}:f>)\nWinners: **${g.winners}**\nHosted by <@${g.host_id}>`)
		.setTimestamp(new Date(g.ends_at));
	if (g.image) e.setImage(g.image);
	const button = new ButtonBuilder()
		.setCustomId('gw:join')
		.setStyle(ended ? ButtonStyle.Secondary : ButtonStyle.Primary)
		.setEmoji('🎉')
		.setLabel(`${count}`)
		.setDisabled(ended);
	return { components: [new ActionRowBuilder().setComponents(button)], embeds: [e] };
}

function pickWinners(entrants, n) {
	const pool = [...entrants];
	const out = [];
	while (pool.length && out.length < n) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
	return out;
}

async function create(channel, { host, prize, winners, durationMs, image }) {
	const g = {
		ends_at: new Date(Date.now() + durationMs),
		entrants: [],
		host_id: host.id,
		image: image ?? null,
		prize,
		winners,
	};
	// Upload the image with the message so it never expires (edits keep the file)
	const payload = buildMessage(g);
	if (image) {
		try {
			const res = await fetch(image);
			const type = res.headers.get('content-type') ?? '';
			if (!res.ok || !type.startsWith('image/')) throw new Error('not an image');
			const ext = (type.split('/')[1] || 'png').split(';')[0].replace('jpeg', 'jpg');
			const name = `giveaway.${ext}`;
			g.image = `attachment://${name}`;
			payload.embeds[0].setImage(g.image);
			payload.files = [{ attachment: Buffer.from(await res.arrayBuffer()), name }];
		} catch {
			// Keep the plain link if the download fails
		}
	}
	const msg = await channel.send(payload);
	await db.query(
		'INSERT INTO giveaways (message_id, guild_id, channel_id, host_id, prize, winners, ends_at, image) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
		[msg.id, channel.guild.id, channel.id, host.id, prize, winners, g.ends_at, g.image],
	);
	return msg;
}

async function end(client, messageId, { reroll = false } = {}) {
	const { rows } = await db.query('SELECT * FROM giveaways WHERE message_id = $1', [messageId]);
	const g = rows[0];
	if (!g) return { error: 'I couldn\'t find that giveaway.' };
	if (g.ended && !reroll) return { error: 'That giveaway already ended. Use reroll to pick a new winner.' };
	if (!g.ended && reroll) return { error: 'That giveaway hasn\'t ended yet.' };

	const winners = pickWinners(g.entrants, g.winners);
	await db.query('UPDATE giveaways SET ended = true, winner_ids = $2 WHERE message_id = $1', [messageId, JSON.stringify(winners)]);

	const channel = await client.channels.fetch(g.channel_id).catch(() => null);
	if (channel) {
		const msg = await channel.messages.fetch(messageId).catch(() => null);
		if (msg) await msg.edit(buildMessage(g, { ended: true, winners })).catch(() => {});
		await channel.send({
			allowedMentions: { users: winners },
			content: winners.length
				? `🎉 ${reroll ? 'New winner:' : 'Congratulations'} ${winners.map(id => `<@${id}>`).join(', ')}! You won **${g.prize}**!`
				: `😢 Nobody joined the **${g.prize}** giveaway.`,
		}).catch(() => {});
	}
	return { winners };
}

async function onButton(interaction) {
	const id = interaction.message.id;
	const { rows } = await db.query('SELECT * FROM giveaways WHERE message_id = $1', [id]);
	const g = rows[0];
	if (!g || g.ended) return interaction.reply({ content: 'This giveaway has ended.', flags: 64 });

	const entrants = new Set(g.entrants);
	let joined;
	if (entrants.has(interaction.user.id)) {
		entrants.delete(interaction.user.id);
		joined = false;
	} else {
		entrants.add(interaction.user.id);
		joined = true;
	}
	g.entrants = [...entrants];
	await db.query('UPDATE giveaways SET entrants = $2 WHERE message_id = $1', [id, JSON.stringify(g.entrants)]);
	await interaction.update(buildMessage(g));
	await interaction.followUp({ content: joined ? '🎉 You joined! Press again to leave.' : 'You left the giveaway.', flags: 64 });
}

// End giveaways whose time is up
function startTicker(client) {
	setInterval(async () => {
		try {
			const { rows } = await db.query('SELECT message_id FROM giveaways WHERE ended = false AND ends_at <= now()');
			for (const r of rows) await end(client, r.message_id);
		} catch (err) {
			console.error('[giveaways]', err.message);
		}
	}, 15e3);
}

module.exports = {
	create,
	end,
	onButton,
	startTicker,
};
