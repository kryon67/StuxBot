// Give or remove a role from every member, slowly to respect Discord's rate limits
const { embed, COLORS } = require('./util');

// guildId -> { cancel: boolean }
const running = new Map();

async function bulkRole(ctx, role, mode) {
	if (running.has(ctx.guild.id)) {
		return ctx.reply({ embeds: [embed(COLORS.error).setDescription('❌ A role-all job is already running here. Use `stoproleall` to cancel it.')] });
	}
	await ctx.defer();
	const members = await ctx.guild.members.fetch();
	const targets = members.filter(m => !m.user.bot && (mode === 'add' ? !m.roles.cache.has(role.id) : m.roles.cache.has(role.id)));
	const total = targets.size;
	if (!total) {
		return ctx.reply({ embeds: [embed(COLORS.success).setDescription(`✅ Nobody needs ${mode === 'add' ? 'that role' : 'that role removed'}.`)] });
	}

	const job = { cancel: false };
	running.set(ctx.guild.id, job);
	const verb = mode === 'add' ? 'Giving' : 'Removing';
	const progress = done => embed(COLORS.primary).setDescription(`⏳ ${verb} ${role} — **${done}/${total}** members${total > 500 ? '\nThis can take a while on big servers.' : ''}`);
	await ctx.reply({ embeds: [progress(0)] });

	let done = 0;
	let failed = 0;
	let lastUpdate = Date.now();
	for (const member of targets.values()) {
		if (job.cancel) break;
		try {
			if (mode === 'add') await member.roles.add(role, `roleall by ${ctx.user.tag}`);
			else await member.roles.remove(role, `unroleall by ${ctx.user.tag}`);
		} catch {
			failed++;
		}
		done++;
		// Update the progress message every 10 seconds
		if (Date.now() - lastUpdate > 10e3) {
			lastUpdate = Date.now();
			await ctx.reply({ embeds: [progress(done)] }).catch(() => {});
		}
	}
	running.delete(ctx.guild.id);
	const result = job.cancel ? `⏹️ Cancelled after **${done}/${total}**.` : `✅ Done: ${role} ${mode === 'add' ? 'given to' : 'removed from'} **${done - failed}** members.`;
	return ctx.reply({ embeds: [embed(job.cancel ? COLORS.warn : COLORS.success).setDescription(result + (failed ? ` (${failed} failed)` : ''))] });
}

function cancel(guildId) {
	const job = running.get(guildId);
	if (!job) return false;
	job.cancel = true;
	return true;
}

module.exports = { bulkRole, cancel };
