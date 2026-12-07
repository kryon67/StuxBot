// One context for both prefix ("st ban @user") and slash ("/ban user") commands
const { ApplicationCommandOptionType: T, ChannelType } = require('discord.js');
const { parseDuration } = require('./util');

const SLASH_TYPES = {
	attachment: T.Attachment,
	boolean: T.Boolean,
	channel: T.Channel,
	duration: T.String,
	integer: T.Integer,
	member: T.User,
	number: T.Number,
	role: T.Role,
	string: T.String,
	user: T.User,
};

// Turn our option list into Discord's slash option format
function toSlashOptions(options = []) {
	// Discord wants required options first
	const sorted = [...options].sort((a, b) => Number(!!b.required) - Number(!!a.required));
	return sorted.map(o => {
		const out = {
			description: (o.description || o.name).slice(0, 100),
			name: o.name,
			required: !!o.required,
			type: SLASH_TYPES[o.type] ?? T.String,
		};
		if (o.choices) out.choices = o.choices.map(c => (typeof c === 'string' ? { name: c, value: c } : c));
		if (o.type === 'channel') out.channel_types = o.channelTypes ?? [ChannelType.GuildText, ChannelType.GuildAnnouncement];
		if (o.min !== undefined) out.min_value = o.min;
		if (o.max !== undefined) out.max_value = o.max;
		return out;
	});
}

// Find a member by username, display name or nickname (no @ needed).
// Tries the longest run of words first so "cool guy reason" can match "cool guy".
async function findMemberByName(guild, words) {
	if (!words.length) return null;
	const first = words[0].toLowerCase();
	// Ask Discord for members whose name starts with the first word, plus whatever is cached
	await guild.members.fetch({ limit: 50, query: first }).catch(() => null);
	const names = m => [m.user.username, m.user.globalName, m.nickname, m.displayName]
		.filter(Boolean).map(n => n.toLowerCase());
	const members = [...guild.members.cache.values()];
	for (let n = Math.min(4, words.length); n >= 1; n--) {
		const wanted = words.slice(0, n).join(' ').toLowerCase();
		const hit = members.find(m => names(m).includes(wanted));
		if (hit) return { member: hit, used: n };
	}
	// Nothing exact: take the first name that starts with the first word
	const partial = members.find(m => names(m).some(x => x.startsWith(first)));
	return partial && first.length >= 3 ? { member: partial, used: 1 } : null;
}

const idFrom = (token, re) => token?.match(re)?.[1] ?? (/^\d{17,20}$/.test(token ?? '') ? token : null);

// Parse prefix arguments in the order the command declares its options
async function parsePrefixArgs(message, options = [], raw) {
	const values = new Map();
	let rest = raw.trim();
	const take = () => {
		const m = rest.match(/^(\S+)\s*/);
		if (!m) return null;
		rest = rest.slice(m[0].length);
		return m[1];
	};
	const peek = () => rest.match(/^(\S+)/)?.[1] ?? null;

	// Replying to someone counts as tagging them (first user/member option only)
	let replyUser = null;
	if (message.reference?.messageId) {
		const ref = await message.fetchReference().catch(() => null);
		if (ref && !ref.webhookId) replyUser = ref.author;
	}
	let replyUsed = false;

	// Attachments come from the message, not the text
	for (const o of options) {
		if (o.type === 'attachment' && message.attachments.size) values.set(o.name, message.attachments.first());
	}

	for (const o of options) {
		if (o.type === 'attachment') continue;
		const isUserOpt = o.type === 'user' || o.type === 'member';
		if (isUserOpt && replyUser && !replyUsed) {
			// A mention or id in the text still wins; otherwise use the replied author
			const t = peek();
			if (!idFrom(t, /^<@!?(\d+)>$/)) {
				replyUsed = true;
				values.set(o.name, o.type === 'member'
					? await message.guild.members.fetch(replyUser.id).catch(() => null)
					: replyUser);
				continue;
			}
		}
		if (!rest) break;
		if (o.rest) {
			values.set(o.name, rest);
			rest = '';
			break;
		}
		const token = peek();
		let value = null;
		switch (o.type) {
			case 'user':
			case 'member': {
				const id = idFrom(token, /^<@!?(\d+)>$/);
				if (id) {
					replyUsed = true;
					if (o.type === 'member') value = await message.guild.members.fetch(id).catch(() => null);
					else value = await message.client.users.fetch(id).catch(() => null);
					break;
				}
				// Plain name: "st kick fesco2" or a display name with spaces
				const found = await findMemberByName(message.guild, rest.split(/\s+/).filter(Boolean));
				if (found) {
					for (let i = 1; i < found.used; i++) take();
					value = o.type === 'member' ? found.member : found.member.user;
				}
				break;
			}
			case 'role': {
				const id = idFrom(token, /^<@&(\d+)>$/);
				value = id
					? message.guild.roles.cache.get(id)
					: message.guild.roles.cache.find(r => r.name.toLowerCase() === token.toLowerCase());
				break;
			}
			case 'channel': {
				const id = idFrom(token, /^<#(\d+)>$/);
				if (id) value = message.guild.channels.cache.get(id) ?? null;
				break;
			}
			case 'integer':
			case 'number': {
				const n = o.type === 'integer' ? parseInt(token, 10) : parseFloat(token);
				if (!Number.isNaN(n) && /^-?\d+(\.\d+)?$/.test(token)) value = n;
				break;
			}
			case 'duration': {
				const ms = parseDuration(token);
				if (ms) value = token;
				break;
			}
			case 'boolean': {
				const t = token.toLowerCase();
				if (['on', 'yes', 'true', '1'].includes(t)) value = true;
				else if (['off', 'no', 'false', '0'].includes(t)) value = false;
				break;
			}
			default: {
				if (o.choices) {
					// Accept the choice value ("es") or its name ("Spanish")
					const hit = o.choices.find(c => {
						const val = typeof c === 'string' ? c : c.value;
						const nm = typeof c === 'string' ? c : c.name;
						return val.toLowerCase() === token.toLowerCase() || String(nm).toLowerCase() === token.toLowerCase();
					});
					if (hit) value = typeof hit === 'string' ? hit : hit.value;
				} else {
					value = token;
				}
			}
		}
		if (value !== null && value !== undefined) {
			take();
			values.set(o.name, value);
		}
	}
	return values;
}

class Context {
	constructor({ client, interaction, message, values, prefix, command }) {
		this.client = client;
		this.interaction = interaction ?? null;
		this.message = message ?? null;
		this.isSlash = !!interaction;
		this.values = values ?? new Map();
		this.prefix = prefix;
		this.command = command;
		const src = interaction ?? message;
		this.guild = src.guild;
		this.channel = src.channel;
		this.member = src.member;
		this.user = interaction ? interaction.user : message.author;
		this._replied = null;
	}

	get(name) {
		if (this.isSlash) {
			const opt = this.command.options?.find(o => o.name === name);
			if (!opt) return null;
			const o = this.interaction.options;
			switch (opt.type) {
				case 'user': return o.getUser(name);
				case 'member': return o.getMember(name);
				case 'role': return o.getRole(name);
				case 'channel': return o.getChannel(name);
				case 'integer': return o.getInteger(name);
				case 'number': return o.getNumber(name);
				case 'boolean': return o.getBoolean(name);
				case 'attachment': return o.getAttachment(name);
				default: return o.getString(name);
			}
		}
		return this.values.get(name) ?? null;
	}

	async defer(ephemeral = false) {
		if (this.isSlash && !this.interaction.deferred && !this.interaction.replied) {
			await this.interaction.deferReply({ flags: ephemeral ? 64 : undefined });
		} else if (!this.isSlash) {
			await this.channel.sendTyping().catch(() => {});
		}
	}

	// Reply to the user; edits the "thinking" message for deferred slash commands
	async reply(payload, { ephemeral = false } = {}) {
		if (typeof payload === 'string') payload = { content: payload };
		payload = { allowedMentions: { parse: [], repliedUser: false }, ...payload };
		if (this.isSlash) {
			const i = this.interaction;
			if (i.deferred && !i.replied) return i.editReply(payload);
			if (i.replied) return i.followUp({ ...payload, flags: ephemeral ? 64 : undefined });
			return i.reply({ ...payload, flags: ephemeral ? 64 : undefined, withResponse: false });
		}
		if (this._replied) return this._replied.edit(payload).catch(() => this.channel.send(payload));
		this._replied = await this.message.reply(payload).catch(() => this.channel.send(payload));
		return this._replied;
	}
}

module.exports = {
	Context,
	parsePrefixArgs,
	toSlashOptions,
};
