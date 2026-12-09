// Stux Bot entry point
const fs = require('node:fs');
const path = require('node:path');
const {
	Client,
	Collection,
	GatewayIntentBits,
	Partials,
	PermissionsBitField,
	ActivityType,
} = require('discord.js');
const db = require('./lib/db');
const { Context, parsePrefixArgs, toSlashOptions } = require('./lib/context');
const { fail } = require('./lib/util');

if (!process.env.DISCORD_TOKEN) {
	console.error('Missing DISCORD_TOKEN environment variable');
	process.exit(1);
}
if (!process.env.DATABASE_URL) {
	console.error('Missing DATABASE_URL environment variable');
	process.exit(1);
}

const client = new Client({
	intents: [
		GatewayIntentBits.Guilds,
		GatewayIntentBits.GuildMembers,
		GatewayIntentBits.GuildMessages,
		GatewayIntentBits.MessageContent,
		GatewayIntentBits.GuildVoiceStates,
		GatewayIntentBits.GuildModeration,
	],
	partials: [Partials.Message, Partials.Channel, Partials.GuildMember],
});

client.commands = new Collection();
client.aliases = new Collection();

// Load every command file under src/commands/<category>/
const commandsDir = path.join(__dirname, 'commands');
for (const category of fs.readdirSync(commandsDir)) {
	for (const file of fs.readdirSync(path.join(commandsDir, category)).filter(f => f.endsWith('.js'))) {
		const command = require(path.join(commandsDir, category, file));
		command.category = category;
		client.commands.set(command.name, command);
		for (const alias of command.aliases ?? []) client.aliases.set(alias, command.name);
	}
}

// Load event handlers under src/events/
for (const file of fs.readdirSync(path.join(__dirname, 'events')).filter(f => f.endsWith('.js'))) {
	const event = require(path.join(__dirname, 'events', file));
	client.on(event.name, (...args) => event.run(client, ...args).catch(err => console.error(`[${event.name}]`, err)));
}

// Check the member has the permissions the command needs
function missingPerms(member, command) {
	if (!command.perms?.length) return [];
	const perms = member?.permissions;
	if (!perms) return command.perms;
	return command.perms.filter(p => !perms.has(PermissionsBitField.Flags[p]));
}

async function execute(command, ctx) {
	const missing = missingPerms(ctx.member, command);
	if (missing.length) {
		return ctx.reply(fail(`You don't have permission to use this (needs: ${missing.join(', ')}).`), { ephemeral: true });
	}
	for (const o of command.options ?? []) {
		if (o.required && (ctx.get(o.name) === null || ctx.get(o.name) === undefined)) {
			return ctx.reply(fail(`Missing **${o.name}**. Usage: \`${ctx.prefix} ${command.name} ${command.usage ?? ''}\``));
		}
	}
	try {
		await command.run(ctx);
	} catch (err) {
		console.error(`[command ${command.name}]`, err);
		await ctx.reply(fail(`Error: ${err.message?.slice(0, 300) ?? 'unknown'}`)).catch(() => {});
	}
}

client.on('messageCreate', async message => {
	if (message.author.bot || !message.guild) return;
	try {
		const config = await db.getConfig(message.guild.id);

		// Automod runs on every message before commands
		const automod = require('./lib/automod');
		if (await automod.check(message, config)) return;

		const prefix = config.prefix || 'st';
		const content = message.content;

		// Voice chat reading (st join): speak what members write in the voice channel chat
		{
			const tts = require('./lib/tts');
			const s = tts.sessions.get(message.guild.id);
			const isCmd = content.toLowerCase().startsWith(prefix.toLowerCase() + ' ') || /^<@!?\d+>/.test(content);
			if (s && message.channel.id === s.channelId && !isCmd && message.member?.voice?.channelId === s.channelId) {
				const text = tts.clean(content, message).slice(0, 400);
				if (text) tts.speak(message.guild.id, text, tts.langFor(config, message.author.id, text));
				return;
			}
		}
		const lower = content.toLowerCase();
		const mention = new RegExp(`^<@!?${client.user.id}>\\s*`);
		let body;
		if (lower.startsWith(prefix.toLowerCase() + ' ')) body = content.slice(prefix.length + 1);
		else if (mention.test(content)) body = content.replace(mention, '');
		else return;

		const [rawName] = body.trim().split(/\s+/);
		if (!rawName) return;
		const name = rawName.toLowerCase();
		let command = client.commands.get(name) ?? client.commands.get(client.aliases.get(name));
		let rawArgs = body.trim().slice(rawName.length);
		// Not a command but a sentence ("st what time is it in Tijuana"): ask the AI
		if (!command && body.trim().split(/\s+/).length >= 3) {
			command = client.commands.get('ask');
			rawArgs = ' ' + body.trim();
		}
		if (!command) return;
		if (!(await db.claim(`msg:${message.id}`))) return;

		const values = await parsePrefixArgs(message, command.options, rawArgs);
		const ctx = new Context({ client, command, message, prefix, values });
		await execute(command, ctx);
	} catch (err) {
		console.error('[messageCreate]', err);
	}
});

client.on('interactionCreate', async interaction => {
	try {
		if (interaction.isChatInputCommand()) {
			const command = client.commands.get(interaction.commandName);
			if (!command || !interaction.guild) return;
			const config = await db.getConfig(interaction.guild.id);
			// Learn the user's Discord language for TTS (not saved if they picked one)
			require('./lib/tts').noteLocale(db, interaction.guild.id, interaction.user.id, interaction.locale).catch(() => {});
			const ctx = new Context({ client, command, interaction, prefix: config.prefix || 'st' });
			await execute(command, ctx);
		} else if (interaction.isButton()) {
			if (interaction.customId.startsWith('gw:')) await require('./lib/giveaways').onButton(interaction);
			else if (interaction.customId === 'rd:answer') await require('./lib/riddles').onButton(interaction);
		} else if (interaction.isModalSubmit()) {
			if (interaction.customId.startsWith('rd:m:')) await require('./lib/riddles').onModal(interaction);
		}
	} catch (err) {
		console.error('[interactionCreate]', err);
		if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
			interaction.reply({ ...fail('Something went wrong.'), flags: 64 }).catch(() => {});
		}
	}
});

client.once('clientReady', async () => {
	console.log(`Connected as ${client.user.tag} in ${client.guilds.cache.size} servers`);
	console.log(`Invite: https://discord.com/oauth2/authorize?client_id=${client.user.id}&scope=bot%20applications.commands&permissions=8`);
	client.user.setActivity('st help | /help', { type: ActivityType.Watching });

	// Register slash commands globally
	const body = client.commands
		.filter(c => c.slash !== false)
		.map(c => ({
			default_member_permissions: c.perms?.length
				? String(c.perms.reduce((acc, p) => acc | PermissionsBitField.Flags[p], 0n))
				: undefined,
			description: c.description.slice(0, 100),
			dm_permission: false,
			name: c.name,
			options: toSlashOptions(c.options),
		}));
	try {
		await client.application.commands.set(body);
		console.log(`Published ${body.length} slash commands`);
	} catch (err) {
		console.error('Failed to publish slash commands', err);
	}

	require('./lib/giveaways').startTicker(client);
});

process.on('unhandledRejection', err => console.error('Unhandled rejection', err));

db.init()
	.then(() => client.login(process.env.DISCORD_TOKEN))
	.catch(err => {
		console.error('Startup failed', err);
		process.exit(1);
	});
