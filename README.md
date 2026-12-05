<p align="center"><img src="assets/StuxBanner.png" alt="Stux" width="600"></p>

# Stux Bot

Bot de Discord para **Stux Hub**: moderación, bienvenidas con tarjeta de imagen, boosts, automod, logs, giveaways, descarga de videos y música.

Prefijo: **`st`** (ej. `st ban @usuario`), y todos los comandos también con **`/`**.

## Comandos

| Categoría | Comandos |
|---|---|
| 🛡️ Moderación | `ban` `unban` `kick` `softban` `timeout`/`mute` `untimeout` `warn` `warnings` `clearwarns` `purge` `slowmode` `lock` `unlock` `nick` `role` |
| 🧰 Utilidad | `say` `embed` `poll` `avatar` `userinfo` `serverinfo` `ping` `help` |
| ⚙️ Configuración | `prefix` `welcome` `leave` `boost` `autorole` `automod` `logs` `createroles` |
| 🎉 Giveaways | `giveaway` `gend` `greroll` |
| 📥 Descargas | `download` |
| 🎵 Música | `play` `skip` `stop` `pause` `resume` `queue` `nowplaying` `volume` `loop` `shuffle` |

`st help <comando>` explica cada uno.

### Ejemplos

```
st say 67
st createroles Miembro Developers Admin
st welcome canal #bienvenidas
st welcome descripcion Bienvenido a **{server}**!\nEres el miembro **{count_ord}**
st welcome fondo https://link-de-imagen.png
st welcome test
st giveaway 1h 1 Nitro
st download https://www.tiktok.com/...
st play never gonna give you up
```

## Hosting (Railway)

Variables:

| Variable | Valor |
|---|---|
| `DISCORD_TOKEN` | Token del bot |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |

En el Developer Portal activa **Server Members Intent** y **Message Content Intent**.

El `Dockerfile` instala ffmpeg y yt-dlp para las descargas y la música.
