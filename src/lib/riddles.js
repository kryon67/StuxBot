// Riddles: an embed with an "Answer" button; a modal takes the guess until someone gets it right
const {
	ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle,
} = require('discord.js');
const db = require('./db');

const COLOR = 0xF1C40F;
const SOLVED = 0x2ECC71;

let ready = null;
function init() {
	ready ??= db.query(`
		CREATE TABLE IF NOT EXISTS riddles (
			message_id TEXT PRIMARY KEY,
			channel_id TEXT NOT NULL,
			guild_id TEXT NOT NULL,
			riddle TEXT NOT NULL,
			answer TEXT NOT NULL,
			solved_by TEXT,
			created_by TEXT
		)`).catch(err => { ready = null; throw err; });
	return ready;
}

// Compare answers loosely: case, accents, punctuation and a leading article do not matter
const norm = s => String(s ?? '')
	.normalize('NFD').replace(/[̀-ͯ]/g, '')
	.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ')
	.replace(/\s+/g, ' ').trim()
	.replace(/^(the|a|an|el|la|los|las|un|una) /, '');

const button = disabled => new ActionRowBuilder().addComponents(
	new ButtonBuilder().setCustomId('rd:answer').setLabel('Answer').setEmoji('💡')
		.setStyle(ButtonStyle.Primary).setDisabled(disabled),
);

const riddleEmbed = riddle => new EmbedBuilder()
	.setColor(COLOR)
	.setTitle('🧩 Riddle')
	.setDescription(`### ${riddle}`)
	.setFooter({ text: 'Press the button to answer · the first correct answer wins' });

// Post a new riddle in a channel
async function post(channel, { riddle, answer, userId }) {
	await init();
	const msg = await channel.send({ embeds: [riddleEmbed(riddle)], components: [button(false)] });
	await db.query(
		'INSERT INTO riddles (message_id, channel_id, guild_id, riddle, answer, created_by) VALUES ($1,$2,$3,$4,$5,$6)',
		[msg.id, channel.id, channel.guild.id, riddle, answer, userId],
	);
	return msg;
}

async function onButton(interaction) {
	await init();
	const { rows } = await db.query('SELECT solved_by FROM riddles WHERE message_id = $1', [interaction.message.id]);
	if (!rows.length) {
		return interaction.reply({ content: '❌ I don\'t remember this riddle anymore.', flags: 64 });
	}
	if (rows[0].solved_by) {
		return interaction.reply({ content: `✅ Already solved by <@${rows[0].solved_by}>.`, flags: 64 });
	}
	const modal = new ModalBuilder()
		.setCustomId(`rd:m:${interaction.message.id}`)
		.setTitle('Your answer')
		.addComponents(new ActionRowBuilder().addComponents(
			new TextInputBuilder().setCustomId('guess').setLabel('What is the answer?')
				.setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(100),
		));
	await interaction.showModal(modal);
}

const lastTry = new Map(); // user -> time of the last wrong answer
async function onModal(interaction) {
	await init();
	const id = interaction.customId.slice('rd:m:'.length);
	const { rows } = await db.query('SELECT * FROM riddles WHERE message_id = $1', [id]);
	const r = rows[0];
	if (!r) return interaction.reply({ content: '❌ I don\'t remember this riddle anymore.', flags: 64 });
	if (r.solved_by) return interaction.reply({ content: `✅ Already solved by <@${r.solved_by}>.`, flags: 64 });

	const wait = 3000 - (Date.now() - (lastTry.get(interaction.user.id) ?? 0));
	if (wait > 0) return interaction.reply({ content: `⏳ Wait ${Math.ceil(wait / 1000)}s before trying again.`, flags: 64 });

	const guess = interaction.fields.getTextInputValue('guess');
	if (norm(guess) !== norm(r.answer)) {
		lastTry.set(interaction.user.id, Date.now());
		return interaction.reply({ content: '❌ Wrong answer, try again!', flags: 64 });
	}

	// Atomic: only the first correct answer wins
	const won = await db.query(
		'UPDATE riddles SET solved_by = $2 WHERE message_id = $1 AND solved_by IS NULL RETURNING message_id',
		[id, interaction.user.id],
	);
	if (!won.rowCount) return interaction.reply({ content: '✅ Someone just solved it before you.', flags: 64 });

	await interaction.reply({ content: '🎉 Correct!', flags: 64 });
	const solved = new EmbedBuilder()
		.setColor(SOLVED)
		.setTitle('🧩 Riddle solved')
		.setDescription(`### ${r.riddle}\n\n✅ **Answer:** ${r.answer}\n🏆 **Solved by:** <@${interaction.user.id}>`);
	await interaction.message?.edit({ embeds: [solved], components: [button(true)] }).catch(() => {});
	await interaction.channel?.send({
		content: `🎉 <@${interaction.user.id}> guessed the riddle!`,
		allowedMentions: { users: [interaction.user.id] },
		reply: interaction.message ? { messageReference: interaction.message.id, failIfNotExists: false } : undefined,
	}).catch(() => {});
}

module.exports = { onButton, onModal, post };
