# Stux Bot

Discord bot for **Stux Hub**: moderation, welcome cards, boosts, autoroles, automod, logs, giveaways, emojis and stickers, video downloads and music.

Prefix: **`st`** (e.g. `st ban @user`). Every command also works with **`/`**, except `st test` and `st test1`.

| Category | Commands |
|---|---|
| Moderation | ban, unban, kick, softban, timeout, untimeout, warn, warnings, clearwarns, purge, slowmode, lock, unlock, nick, role, roleall, unroleall, stoproleall |
| Setup | prefix, welcome, leave, boost, autorole (`roleadd`), logs, automod, createroles, test, test1 |
| Emojis & Stickers | emoji, sticker |
| Utility | help, say, embed, avatar, banner, userinfo, serverinfo, roleinfo, membercount, ping, poll |
| Fun | edit (AI), meme, 8ball, coinflip |
| Giveaways | giveaway, gend, greroll |
| Downloads | download |
| Music | play, skip, stop, pause, resume, queue, nowplaying, volume, loop, shuffle |

## Examples

- `st roleadd @Member`: everyone who joins gets @Member (run it again to remove).
- `st roleall @Member`: gives @Member to every member.
- `st emoji cool` + an attached image: creates the `:cool:` emoji.
- `st sticker cool` + an attached image: creates a sticker.
- `st giveaway 1h 1 Nitro` + an attached image: giveaway with a picture.
- `st test` / `st test1`: fake welcome / fake boost preview.

## Deploy (Railway)

Variables: `DISCORD_TOKEN`, `DATABASE_URL` (Postgres), `CF_ACCOUNT_ID` + `CF_API_TOKEN` (free Cloudflare Workers AI for `st edit`; or `GEMINI_API_KEY`, paid). The Docker image includes ffmpeg and yt-dlp.

The bot needs the **Server Members** and **Message Content** intents enabled in the Developer Portal.
