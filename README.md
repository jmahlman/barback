<div align="center">

<img src="docs/banner.png" alt="Barback — Your personal bar assistant." width="640">

**Your personal bar assistant.**

Track what is actually on your shelf, keep your own recipes, and find out what
you can make tonight. Self-hosted, one container, no account anywhere else.

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](LICENSE)
[![CI](https://github.com/jmahlman/barback/actions/workflows/ci.yml/badge.svg)](https://github.com/jmahlman/barback/actions/workflows/ci.yml)
[![Container](https://img.shields.io/badge/ghcr.io-barback-2496ED?logo=docker&logoColor=white)](https://github.com/jmahlman/barback/pkgs/container/barback)

<table>
  <tr>
    <td align="center">
      <a href="docs/screenshots/bar.png"><img src="docs/screenshots/bar.png" alt="The Bar tab: how many recipes you can make, and the ones ready to pour" width="400"></a><br>
      <sub><b>Bar</b> — what you can pour tonight</sub>
    </td>
    <td align="center">
      <a href="docs/screenshots/inventory.png"><img src="docs/screenshots/inventory.png" alt="The Inventory tab: bottles grouped by category, each marked in or out of stock" width="400"></a><br>
      <sub><b>Inventory</b> — everything behind your bar</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="docs/screenshots/recipes.png"><img src="docs/screenshots/recipes.png" alt="The Recipes tab: your recipe book, each drink checked against your shelf" width="400"></a><br>
      <sub><b>Recipes</b> — your book, checked against your shelf</sub>
    </td>
    <td align="center">
      <a href="docs/screenshots/discover.png"><img src="docs/screenshots/discover.png" alt="The Discover tab: cocktails from cocktail.glass that your shelf can already make" width="400"></a><br>
      <sub><b>Discover</b> — new cocktails you can already make</sub>
    </td>
  </tr>
</table>

<sub>Click any screenshot for full size.</sub>

</div>

---

## Contents

- [What it does](#what-it-does)
- [Install it as an app](#install-it-as-an-app)
- [API lookups only happen when you ask](#api-lookups-only-happen-when-you-ask)
- [Choosing a provider](#choosing-a-provider)
- [Settings](#settings)
- [Running it](#running-it)
  - [Behind a reverse proxy](#behind-a-reverse-proxy)
  - [Your data](#your-data)
- [Configuration](#configuration)
- [Authentication](#authentication)
  - [local (default)](#local-default)
  - [proxy](#proxy)
  - [none](#none)
  - [Account creation](#account-creation)
  - [Switching mode](#switching-mode)
  - [Break-glass administrator access](#break-glass-administrator-access)
  - [Which to choose](#which-to-choose)
- [Usernames](#usernames)
- [Releases and updates](#releases-and-updates)
  - [Cutting a release](#cutting-a-release)
  - [Updating an instance](#updating-an-instance)
- [Managing people](#managing-people)
- [Development](#development)
  - [Layout](#layout)
- [Built with](#built-with)
- [How AI is used](#how-ai-is-used)
- [Not done yet](#not-done-yet)
- [Licensing](#licensing)
  - [Barback itself](#barback-itself)
  - [Third-party code](#third-party-code)
  - [The photograph](#the-photograph)
  - [The wordmark typeface](#the-wordmark-typeface)
  - [Outside services](#outside-services)
- [Credits](#credits)

## What it does

**Inventory** — Everything behind your bar: spirits, liqueurs, vermouth,
bitters, syrups, juices, mixers, fresh ingredients and garnishes. Mark things
in or out of stock with one tap. Scan a bottle's barcode with your phone to
add it, or to put something you've just re-bought back in stock in one tap.

**Recipe book** — Your own drinks, with ingredients, measures, instructions,
glassware, method, garnish, notes, a photo and a rating. Dated tasting notes
let you record what you'd change next time.

**Photographs** — Take one, or let a saved cocktail bring its own. Pictures
are shrunk in the browser before they are uploaded and resized again on the
server, so a photo straight off a phone does not take an age to send or sit
on your disk at full size. Saving a drink from Discover copies its picture
into your own uploads folder rather than linking to it, so the recipe stays
intact if the provider reorganizes its files — and the page says where the
photo came from until you put your own there. Tap any photo to see it larger.

**What can I make** — Every recipe is checked against your inventory and
labeled "you can make this" or "missing X". Optional ingredients never block a
drink. A small amount of bartender knowledge is built in:

- Brand names collapse to their base: *Beefeater London Dry Gin* → `gin`
- Families: having *rum* covers a recipe calling for *white rum*
- Stand-ins: *simple syrup* for *sugar*, *rye* for *bourbon*, and the UI says
  "Using … instead"
- Garnishes never block a drink
- Staples like ice, water and salt are assumed rather than nagged about

The last three are switches under **Settings → Matching**, so a stricter bar can
turn them off. They apply to the whole instance: the owner changes them, and
everyone else can see them (Inventory links there too). When one of them is why
something shows as missing, the recipe page says which, and links to it.

**Discover** — The same matching run against an online cocktail database, so
you can find drinks you've never written down. It also tells you which single
bottle would unlock the most new drinks.

**Settings** — Choose which cocktail service to use and paste in your API
keys, without touching a config file or redeploying.

**People** — The owner can add accounts, set or replace passwords, sign
someone out everywhere, suspend an account, and delete one along with its
data.

## Install it as an app

Barback can be installed like an app: its own window with no browser
controls, an icon on your home screen or dock, and shortcuts to Inventory,
Recipes and Discover from a long-press (Android) or right-click (desktop).
**Settings → Account → Install as an app** offers one-tap install in Chrome and
Edge, and shows the steps for Safari on iPhone and iPad (Share, then Add to
Home Screen; on newer iOS, Share is in the ⋯ menu by the address bar). Installing
needs your HTTPS address.

On phones it runs edge to edge, clear of the notch and the home indicator.
When the server is updated, a notice offers **Reload**.

**Offline**, your recipe book and inventory still open and can be searched,
as they were the last time you were online. Discover, barcode lookup,
Settings and saving changes need a connection, and say so. A card explains
this once when the connection drops, then a slim **Running offline** strip
stays at the top until it is back.

The saved copy is only ever a fallback: while the server can be reached you
always get the live page. Behind a reverse proxy, Barback being down looks
like "502 Bad Gateway" rather than no connection, so that counts as offline
too.

The copies are kept in your browser and made only from your own signed-in
pages. They are deleted when you sign out, and when one of those pages sends
you to sign in, which is how an expired session shows up. With SSO, that
means an expired Authelia (or similar) session clears them on your next
visit. While truly offline, though, nothing can check who you are, so anyone
holding the device can read the saved copies; the device's own lock is what
protects them. Set `BARBACK_OFFLINE=false` to turn this off: on their next
visit, browsers delete the copies and stop keeping them.

## API lookups only happen when you ask

Barback never calls an outside service on its own. Loading, refreshing or
browsing any page makes zero outbound requests. A provider is contacted only
when you press one of these:

- **Check … now** on Discover
- **Look it up on …** next to the search box
- **Look it up on …** on a drink that isn't saved yet
- **Save to my book** when importing a drink
- **Test connection** on the Settings page
- **Scan a barcode** on Inventory, once a barcode has actually been read
- **Test lookup** in Settings → Barcode lookup

Everything fetched is cached in your own database, so afterwards Discover works
entirely offline. Every outbound call is logged to the server output as
`[cocktailglass] GET …`, `[cocktaildb] GET …`, `[apininjas] GET …` or
`[upcitemdb] GET …`, so you can
confirm this for yourself. Clear the cache from Discover or Settings.

Saved cocktails never expire or update on their own. Discover shows when each
provider was last fetched; press **Check … again** to get its latest recipes.

Reading a barcode is not a lookup. The camera frames and the decoder stay in
your browser — the decoder is served from Barback itself, not a CDN — so a
scan only becomes a request when there is a barcode to ask about, and then it
sends the digits and nothing else. Barcode lookups can be switched off
entirely in Settings; the scanner still fills the barcode in, and you type the
name yourself.

Structurally, nothing that renders a page is allowed to import a provider;
network calls live in `src/actions/` behind a button.

**One exception, and it is opt-in.** If you switch on automatic update
checking (Settings → Releases), Barback asks GitHub's public releases API
once a day whether there is a newer version. It is off by default, it sends
nothing about your instance, and the button beside it does the same thing on
demand. That is the only request Barback ever makes without being asked.

## Choosing a provider

Three services are supported. Pick one on the Settings page.

| | cocktail.glass | TheCocktailDB | API Ninjas |
| --- | --- | --- | --- |
| Key needed | **no** | free key `1` | yes |
| Recipes | 500 | about 440 | — (search only) |
| Photos | yes | yes | no |
| Glass, category, alcoholic | yes | yes | no |
| Measures | **numbers and units** | separate text field | embedded in the text, parsed out |
| Garnishes | **listed separately** | mixed in with ingredients | mixed in with ingredients |
| Stable links to a drink | yes | yes | no — matched by name |
| Whole catalog | **one request** | 36 requests | no |
| Free tier | no rate limits | non-commercial | non-commercial, monthly quota |

**cocktail.glass is the default.** It needs no key, hands over all 500
recipes in a single request, and publishes them as structured data: an
amount, a unit and a type for every ingredient, rather than text to be
picked apart. Garnishes come in their own list, so a missing lime wheel never
stops Barback telling you a drink is makeable. Of the three, it is the one
your shelf matches against most accurately.

It offers no per-recipe or search endpoint, only the whole catalog, so
everything — Discover, the "look it up" box, saving a drink — reads that one
file. Barback keeps a local copy of it **with the site's permission**, and
matches against that copy offline from then on.

**TheCocktailDB** is a good second choice, with photos and stable links. Its
free key cripples one thing: `filter.php?i=<ingredient>` returns a single
drink, and filtering on several ingredients at once is premium-only. Barback
works around it by downloading the whole catalog a letter at a time — 36
requests, made once — and matching locally from then on.

**API Ninjas** is worth having as an alternative source. Two caveats:

- Its ingredient search matches substrings, so asking for `gin` returns drinks
  whose only match is *ginger ale*. Barback filters those out after fetching,
  but they still consume part of the 10-result budget.
- Its ingredient strings mix measure and name together
  (`"1 1/2 oz Tequila, Lunazul Reposado"`). Barback parses these, keeping the
  measure exactly as published, but it is inference rather than structured data.

Measures are kept **exactly as each service publishes them**, so
cocktail.glass recipes are in milliliters and TheCocktailDB's are mostly in
ounces.

Fallback between providers is **off by default**. They return noticeably
different data, and switching silently would change your results for reasons
the page does not show. Turn it on in Settings if you would rather have an
answer than an error.

## Settings

The Settings page holds the provider choice and the API keys for the two
providers that need one. Values saved there live in your database and take
precedence over environment variables, so you can rotate a key or switch
provider without redeploying. Keys are never sent back to the
browser — only a masked form showing the last four characters.

Settings belong to the **instance owner**, which is simply the first account
created. Other accounts see a locked page and are sent none of the
configuration, except the matching rules, which they can read but not change.

## Running it

You need Docker. Nothing else — no separate database, no external services.

```bash
git clone https://github.com/jmahlman/barback.git && cd barback
```

`docker-compose.yml` points at the published image
(`ghcr.io/jmahlman/barback:latest`), so there is nothing to build. To compile
your own, swap `image:` for the `build:` lines commented out under it. The
Dockerfile lives in `docker/` but builds from the repository root:
`docker build -f docker/Dockerfile .`

Create a `.env` next to `docker-compose.yml`:

```bash
printf 'BETTER_AUTH_SECRET=%s\n' "$(openssl rand -base64 32)" > .env
```

Then start it:

```bash
docker compose up -d
```

Open <http://localhost:3000>. A new instance shows a welcome page and asks you
to create the administrator account — every other page redirects there until
you do.

That account owns the instance: it manages everyone else, the cocktail API
keys, and how people sign in. **It keeps its password even if you later switch
to signing in through a reverse proxy**, which is deliberate — it is how you
get back in at the server's own address if the proxy is ever down. Store the
password somewhere safe.

Once you are in, set `ALLOW_SIGNUPS=false` in `.env` and run
`docker compose up -d` again, so nobody can register themselves. Add people
from the **People** page instead.

If you already run an SSO proxy, or want no login at all, see
[Authentication](#authentication) — you can switch from the Settings page
without a restart.

### Behind a reverse proxy

Set `BETTER_AUTH_URL` to the public URL, with no trailing slash:

```env
BETTER_AUTH_URL=https://bar.example.com
```

Serve it over HTTPS. Session cookies are marked secure on https URLs, and
**barcode scanning needs it too**: browsers only open a camera on a secure
page. `https://bar.example.com` is one, and so is `http://localhost:3000` on
the machine itself — but `http://nas.local:3000` and `http://192.168.1.50:3000`
are not, and no browser setting on a phone will make them one.

Reaching Barback that way is not the end of scanning. It offers to decode a
photo instead, which has no such restriction and uses your phone's own camera
app, so you still get autofocus and the flash. It is one tap more than live
scanning and reads the same barcode.

If your proxy injects a Content-Security-Policy, the decoder needs
`script-src 'wasm-unsafe-eval'`. Without it scanning fails with nothing but a
console error to show for it.

### Your data

Everything lives in the `barback-data` volume: `barback.db` (SQLite) and
`uploads/` (recipe photos). That volume is the whole backup. There is no
config file to carry with it: everything set on the Settings page, API keys
included, is in the database.

```bash
docker run --rm -v barback-data:/data -v "$PWD":/backup busybox \
  tar czf /backup/barback-backup.tar.gz -C /data .
```

To move to another machine, restore that archive into a new `barback-data`
volume and bring your `.env` along with it. **`BETTER_AUTH_SECRET` is not in
the volume.** Start the new instance with a different one and your data is all
there, but every sign-in is invalidated, so everyone has to sign in again.

## Configuration

Every variable is optional except `BETTER_AUTH_SECRET`.

Anything cocktail-related here is only a starting value; the Settings page
overrides it.

| Variable | Default | Purpose |
| --- | --- | --- |
| `AUTH_MODE` | `local` | `local`, `proxy` or `none` |
| `BETTER_AUTH_SECRET` | — | **Required in `local` mode.** `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `http://localhost:3000` | Public URL, no trailing slash. Passkeys are tied to its domain |
| `ALLOW_SIGNUPS` | `true` | Starting value for the Settings toggle |
| `AUTH_PROXY_SHARED_SECRET` | — | `proxy` mode: strongly recommended |
| `AUTH_PROXY_ADMIN_GROUP` | — | `proxy` mode: group mapped to admin |
| `SINGLE_USER_NAME` | `You` | `none` mode: name, only if no account exists yet |
| `AUTH_LOCAL_ADMIN_FALLBACK` | `true` | `false` disables break-glass admin sign-in |
| `COCKTAIL_PROVIDER` | `cocktailglass` | `cocktailglass`, `cocktaildb` or `apininjas` |
| `COCKTAIL_PROVIDER_FALLBACK` | `false` | Try the others on failure |
| `COCKTAILDB_API_KEY` | `1` | TheCocktailDB key |
| `API_NINJAS_API_KEY` | — | API Ninjas key |
| `BARCODE_LOOKUP` | `true` | `false` stops barcode lookups; scanning still works |
| `UPCITEMDB_API_KEY` | — | Optional. Blank uses UPCitemdb's free tier |
| `DATABASE_URL` | `file:/data/barback.db` | SQLite location |
| `UPLOAD_DIR` | `/data/uploads` | Where photos are written |
| `BARBACK_OFFLINE` | `true` | `false` stops browsers keeping offline copies, and deletes the ones they have |

## Authentication

Pick one of three modes with `AUTH_MODE`. It takes a restart to change.

### `local` (default)

Barback's own email and password. The first account created becomes the
**instance owner**. Once you have yours, set `ALLOW_SIGNUPS=false` so nobody
else can register, and add people from the **People** page instead.

Barback sends no email, so there is no self-service password reset — the
owner sets passwords from People.

**Passkeys.** Anyone can add a passkey under **Settings → Account** and then
sign in with Face ID, Touch ID, Windows Hello or a security key instead of
typing a password; browsers that support it offer the passkey right in the
username field. A passkey is only ever an extra way in to an existing account,
so it never gets around closed signups, and the password keeps working. Two
things to know:

- They need HTTPS (or `localhost`), like the barcode scanner.
- They are tied to the domain in `BETTER_AUTH_URL`. Opened at any other
  address, Barback does not offer them, and if the instance moves to a new
  domain, everyone signs in with their password and adds new ones.

Passkeys are for `local` mode only. In `proxy` mode your proxy handles
sign-in, and break-glass access happens at the server's own address, where a
passkey made for the public domain cannot work.

### `proxy`

For running behind Authelia, Authentik, Traefik forward-auth, oauth2-proxy,
Caddy, or anything else that authenticates first and passes the result on.
Barback reads the identity from request headers and creates the account the
first time it sees someone. Password sign-in is switched off entirely: the
endpoints return 404.

```env
AUTH_MODE=proxy
AUTH_PROXY_SHARED_SECRET=<openssl rand -base64 32>
AUTH_PROXY_ADMIN_GROUP=barback-admins
```

Default header names, which match Authelia and Authentik:

| Header | Purpose |
| --- | --- |
| `Remote-User` | Username. **This is what accounts are matched on.** |
| `Remote-Email` | Email. Used when no username arrives, and to fill one in. |
| `Remote-Name` | Display name. Optional. |
| `Remote-Groups` | Comma separated. Used for the admin mapping. |

Override any of them with `AUTH_PROXY_USER_HEADER`,
`AUTH_PROXY_EMAIL_HEADER`, `AUTH_PROXY_NAME_HEADER` and
`AUTH_PROXY_GROUPS_HEADER`.

**Matching happens on the username first.** Authelia sends
`Remote-User: john`, not an address, so an account you created as `john`
locally is the same account when the proxy later vouches for `john`. If your
proxy sends a username but no email, Barback stores a placeholder built from
`AUTH_PROXY_EMAIL_DOMAIN` (default `proxy.local`) and replaces it
automatically the first time a real address arrives — without creating a
second account.

**On a new instance, set up with your proxy username.** The setup page asks
for an administrator account before anything else, even in proxy mode. Give
it the username your proxy sends (your Authelia login) and the same email.
If neither matches, the first time you come through the proxy Barback creates
a second, ordinary account for you, and the owner account is one the proxy
never signs you in to. Usernames cannot be changed afterwards, so on a fresh
instance the fix is to stop it, empty its data, and set up again.

> **Set `AUTH_PROXY_SHARED_SECRET`.**
>
> Header-based identity is only as trustworthy as the guarantee that nothing
> can reach Barback except through the proxy. That guarantee is easy to lose
> by accident — a published port, a second network on the container — and the
> failure is silent and total: anyone who can reach the app sets `Remote-User`
> to your username and is you.
>
> The shared secret is a second lock that does not depend on getting the
> network right. Barback checks it before reading any identity header, so a
> request that bypassed the proxy is refused outright. Configure your proxy to
> send it as `X-Barback-Proxy-Secret` (override with
> `AUTH_PROXY_SECRET_HEADER`).
>
> It is optional, because a properly isolated deployment does not strictly
> need it. Barback warns on startup and on the People page when it is unset.

Suspending someone in Barback blocks them even if the proxy still lets them
through, so you can cut off access without touching your directory.

#### Worked example: SWAG + Authelia

This is the common linuxserver.io setup. Authelia does the authenticating;
SWAG (nginx) does the proxying and is what actually talks to Barback.

**1. Keep Barback off the network.** This is the part that matters most.
Put it on SWAG's Docker network and publish no ports, so the only route in is
through the proxy:

```yaml
services:
  barback:
    image: ghcr.io/jmahlman/barback:latest
    container_name: barback
    restart: unless-stopped
    # Note: no "ports:" section. SWAG reaches it by container name.
    networks:
      - swag
    environment:
      AUTH_MODE: "proxy"
      BETTER_AUTH_URL: "https://barback.example.com"
      AUTH_PROXY_SHARED_SECRET: "<openssl rand -base64 32>"
      AUTH_PROXY_ADMIN_GROUP: "barback-admins"
    volumes:
      - barback-data:/data

networks:
  swag:
    external: true
    # The name of the network SWAG is on. Yours may differ; see below.
    name: swag

volumes:
  barback-data:
```

`swag` has to be the name of a network that already exists:
`external: true` joins one and never creates it. If Compose says *network
swag declared as external, but could not be found*, ask SWAG which networks
it is on and put that name in `name:`:

```bash
docker inspect swag --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}'
```

It is often `swag_default`, or whatever you named it (`proxy_net` is common on
Synology). If it prints only `bridge`, SWAG is on Docker's default network,
where containers cannot find each other by name: create one with
`docker network create swag`, then add SWAG to it.

To keep the data in a folder rather than a named volume, use its path, for
example `- /volume2/docker/barback:/data`, and drop the `volumes:` block at the
bottom. Barback runs as user ID 1000, so the folder must belong to it:
`sudo chown -R 1000:1000 /volume2/docker/barback`.

With no ports published there is no way in except through SWAG. To keep a
way in for when the proxy is down, see
[Break-glass administrator access](#break-glass-administrator-access).

**2. Add the proxy conf** at
`/config/nginx/proxy-confs/barback.subdomain.conf` in SWAG:

```nginx
server {
    listen 443 ssl;
    listen [::]:443 ssl;

    server_name barback.*;

    include /config/nginx/ssl.conf;

    # Recipe photos. Barback shrinks them in the browser before sending, so
    # an upload is normally well under a megabyte; this is headroom for the
    # cases where it cannot.
    client_max_body_size 16M;

    # Authelia. Needed once per server block.
    include /config/nginx/authelia-server.conf;

    location / {
        # Requires an Authelia session, and sets the Remote-* headers.
        include /config/nginx/authelia-location.conf;

        include /config/nginx/proxy.conf;
        include /config/nginx/resolver.conf;

        set $upstream_app barback;
        set $upstream_port 3000;
        set $upstream_proto http;
        proxy_pass $upstream_proto://$upstream_app:$upstream_port;

        # Proves to Barback that the request came through SWAG.
        # Must match AUTH_PROXY_SHARED_SECRET exactly.
        proxy_set_header X-Barback-Proxy-Secret "<the same secret>";
    }
}
```

**3. Let Authelia protect the domain**, in its `configuration.yml`:

```yaml
access_control:
  rules:
    - domain: barback.example.com
      policy: two_factor
      # Optional: restrict to a group, and reuse it for Barback admins.
      subject:
        - "group:barback-users"
```

Nothing else is needed. `authelia-location.conf` already contains the
`auth_request_set` and `proxy_set_header Remote-*` lines that pass the
identity through, and Barback reads exactly those four header names by
default.

#### Why the secret is separate from Authelia

Authelia never sees the shared secret, and does not need to. The chain is:

```
browser → SWAG ──(auth subrequest)──→ Authelia
             │
             └──(Remote-User + X-Barback-Proxy-Secret)──→ Barback
```

Authelia tells SWAG *who* the person is. SWAG then calls Barback and attaches
both the identity and the secret. So the secret is a fact shared between SWAG
and Barback only — it goes in the nginx `proxy_set_header` line and in
Barback's environment, nowhere else.

It is worth being precise about what it does and does not protect:

- **It does not stop header spoofing through SWAG.** Nginx already handles
  that: `authelia-location.conf` sets `Remote-User` from Authelia's response
  with `proxy_set_header`, which overwrites whatever the browser sent.
- **It stops the proxy being skipped.** If Barback is ever reachable directly
  — a published port, a second Docker network, a host firewall change, a
  future `docker compose` edit — then without the secret, `curl -H
  'Remote-User: you' http://host:3000/` is a full login as you. With it, that
  request is refused before the identity headers are even read.

In other words, the secret turns "only SWAG can reach Barback" from an
assumption you have to keep true forever into something Barback checks on
every request.

#### If it is not working

Barback prints what it expects when it starts in proxy mode:

```
[auth] AUTH_MODE=proxy. Expecting these headers from your reverse proxy:
         user:   remote-user
         email:  remote-email
         name:   remote-name
         groups: remote-groups
         secret: x-barback-proxy-secret (required on every request)
```

And it says why any rejected request was rejected, naming the headers that
did arrive:

```
[auth] proxy request rejected: AUTH_PROXY_SHARED_SECRET is set but no
       x-barback-proxy-secret header arrived (received: remote-user,
       remote-email)
```

`docker logs barback` is the fastest way to tell the difference between
"SWAG is not forwarding anything", "the secret does not match", and
"Authelia is not populating the user". A browser that keeps landing on the
sign-in page tells you none of that.

### `none`

No authentication at all. Everyone who reaches the instance is the same single
user. Reasonable on a private network where the whole household shares one
bar; a bad idea anywhere else. Barback warns loudly on startup.

```env
AUTH_MODE=none
SINGLE_USER_NAME=You
```

There is nothing to sign in or out of, and the People page says as much.

### Account creation

Whether people can register themselves is a toggle on the Settings page,
under Authentication. `ALLOW_SIGNUPS` sets the starting value; after that the
toggle wins, and it applies on the next request.

It only applies in `local` mode. Under a proxy, accounts appear when your
proxy sends someone through, and with authentication off there is only one
account.

Wrong passwords are limited to 10 per account every 5 minutes. Passkeys are
not affected.

### Switching mode

The mode lives on the **Settings** page as a dropdown. Changing it spells out
what will happen, asks you to confirm, and takes effect on the very next
request — nothing restarts.

Two switches are refused outright, because they would lock you out:

- **To `local` without `BETTER_AUTH_SECRET`**, since sign-ins would not
  survive a restart.
- **To `proxy` when the request you are making did not come through a
  proxy.** If Barback cannot see the identity headers on your own request,
  no proxy is in front of it yet, and switching would leave no way in.

`AUTH_MODE` in the environment **overrides** the dropdown — the opposite of
every other setting, and on purpose. It is the way back in that does not
need a working login. Set `AUTH_MODE=local`, restart, and you are back; the
Settings page then shows the mode as fixed until you remove it again.

### Break-glass administrator access

In `proxy` and `none` mode the administrator can still sign in with a
password by reaching Barback directly rather than through the proxy. This is
what gets you in when the proxy is down or misconfigured.

**It has to be a secure page.** When `BETTER_AUTH_URL` is `https://…`, the
sign-in cookie is one browsers only keep on HTTPS or on `localhost`. Opened as
`http://nas:3000`, the password is accepted but the browser discards the
cookie, and you land back on the sign-in form. Reach the port as `localhost`
instead, through an SSH tunnel:

```bash
ssh -L 3000:localhost:3000 you@nas
```

then open `http://localhost:3000` on your own computer. This needs the port
published on the server; publishing it to the server alone keeps it off your
network while still letting a tunnel reach it:

```yaml
    ports:
      - "127.0.0.1:3000:3000"
```

It is deliberately narrow:

- **Administrators only.** An ordinary account with a password is refused,
  and told why rather than being bounced in a loop.
- **Inert until armed.** It does nothing until an administrator actually has
  a password, so an instance that has never had one has no password surface.
- **Visible.** The People page states whether it is ready, and the sign-in
  page says the form is there for administrators.

The first-run setup creates the account with a password, so this is ready
from the start. To arm or change it later, open **People**, pick the
administrator, and set a password. Switch it off entirely with
`AUTH_LOCAL_ADMIN_FALLBACK=false`.

### Which to choose

| | local | proxy | none |
| --- | --- | --- | --- |
| Separate accounts | yes | yes | no |
| Barback holds passwords | yes | no | no |
| Works with SSO / 2FA | no | via your proxy | no |
| Needs `BETTER_AUTH_SECRET` | yes | only for break-glass | no |
| Break-glass admin password | n/a | yes | yes |
| Exposed safely to the internet | with care | yes, via the proxy | **no** |

## Usernames

Every account has a username as well as an email, and **either one signs you
in**. The username is the important half: it is what reverse proxies send,
and what keeps one person as one account however they arrive.

- First-run setup asks for a username. The email is optional — Barback sends
  no mail, and a placeholder is stored if you leave it blank.
- Accounts created from the People page take a username too.
- Accounts created by self-registration get one derived from the email,
  with a numeric suffix if that is taken (`john`, then `john2`).
- Accounts provisioned by a proxy take the username it sends.

Usernames are lowercased and stripped to letters, numbers, dots, hyphens and
underscores, so `John` and `john` are the same person. A handful of names
such as `admin` and `root` are reserved.

The lookup from username to account happens on the server, and a wrong
username returns the same message as a wrong password, so the form cannot be
used to discover who has an account.

## Releases and updates

**Settings → Releases** lists every published release with its changelog,
rendered from the Markdown in the GitHub release. It also tells you whether
what you are running is behind.

Like everything else, opening the page makes no network request — it reads a
cached copy. Refresh it with **Check now**, or tick *Check once a day
automatically* and Barback will keep it current by itself.

When a newer release is known, the Settings entry in the navigation carries a
dot and the version number, and the Releases tile inside Settings is tagged
too. Only the instance owner sees it, since nobody else can act on it.
**Dismiss** on the release banner clears the badge until something newer than
the dismissed version appears, so it cannot nag you about an update you have
decided to skip.

Unauthenticated GitHub requests are capped at 60 an hour per IP, which is far
more than a daily check needs. Set `GITHUB_TOKEN` if you are behind a shared
address and hit the limit.

### Cutting a release

Versions are dates: `YYYY.MDD.N`, the year, then the month and day, then a
counter for that day. 1 December 2026's first release is `2026.1201.0`, and a
second that day is `2026.1201.1`. Before 9 October the month has no leading
zero (5 January is `2027.105.0`), because versions must be valid semver; they
still sort in date order.

Releases are automated. Add the release's notes under its version in
`CHANGELOG.md`, then tag; the tag is the only other manual step:

```bash
npm version "$(npm run -s version:next)"
```

```bash
git push --follow-tags
```

The tag triggers `.github/workflows/release.yml`, which:

1. refuses to continue if the tag and `package.json` disagree, so the version
   the app reports always matches the image;
2. builds the image for `linux/amd64` and `linux/arm64`;
3. pushes it to `ghcr.io/jmahlman/barback`, tagged with the full version and
   `latest` for non-prereleases;
4. publishes the GitHub Release, with that version's `CHANGELOG.md` section
   first and the commits since the previous tag below it — which is exactly
   what the app then shows.

A tag containing a hyphen (`v2026.1215.0-rc.1`) is published as a pre-release
and does not move `latest`.

`.github/workflows/ci.yml` typechecks, builds and builds the Docker image on
every push and pull request, so a tag is only ever cut from something that
already works.

### Updating an instance

```bash
docker compose pull && docker compose up -d
```

Migrations run automatically when the container starts. Your database and
uploads live on the `barback-data` volume and are not touched.

## Managing people

In `local` and `proxy` modes the owner gets a **People** page.

- **Add someone** (local only) with a name, username, optional email and
  optional password.
- **Set a password** (local only), replacing whatever they had.
- **Sign out of all devices** drops their sessions immediately.
- **Suspend** blocks sign-in by every route and revokes live sessions.
- **Delete** removes the account with its inventory, recipes and notes. This
  cannot be undone.

The owner cannot suspend or delete themselves, so an instance can never be
locked out of its own administration.

In `proxy` mode accounts appear by themselves the first time each person
arrives, so there is no Add button; everything else works the same.

## Development

```bash
npm install
cp .env.example .env     # then set BETTER_AUTH_SECRET
npx prisma migrate dev
npm run dev
```

Optional starter data — a stocked bar and four classic recipes — for an account
you've already created:

```bash
SEED_EMAIL=you@example.com npm run seed
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server on :3000 |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:migrate` | Create and apply a migration |
| `npm run db:studio` | Browse the database |
| `npm run seed` | Starter data (needs `SEED_EMAIL`) |
| `npm run licenses` | Regenerate the open-source license list |
| `npm version <major\|minor\|patch>` | Bump the version and tag a release |

### Layout

```
docker/                        Dockerfile, entrypoint, the image's Prisma config
docker/prisma-cli/             The image's Prisma CLI version and lockfile
.config/prisma.ts              Prisma config for development
prisma/schema.prisma           Data model and migrations
src/lib/ingredients.ts         Name normalization, families, substitutions
src/lib/matching.ts            Makeability scoring and ranking
src/lib/matching-rules.ts      The switchable rules, read from Settings
src/lib/settings.ts            Settings, database over environment
src/lib/auth-mode.ts           Which authentication mode is active
src/lib/setup.ts               First-run state
src/lib/identity.ts            Username rules, email-or-username telling
src/lib/releases.ts            GitHub releases and update checking
.github/workflows/release.yml  Tag -> image on GHCR -> GitHub Release
scripts/generate-licenses.mjs  Builds the license list from node_modules
src/lib/session.ts             Resolves the current user, per mode
src/lib/owner.ts               Who owns the instance
src/lib/admin-context.ts       Marks admin-initiated user creation
src/lib/providers/types.ts     The provider interface
src/lib/providers/cocktail-glass.ts  cocktail.glass, the default
src/lib/providers/cocktail-glass-parse.ts  Its catalog, read (pure, testable)
src/lib/providers/cocktaildb.ts   TheCocktailDB
src/lib/providers/api-ninjas.ts   API Ninjas
src/lib/providers/api-ninjas-parse.ts  Measure/name parsing (pure, testable)
src/lib/providers/cache.ts     Caching shared by all providers
src/lib/providers/registry.ts  Provider choice and fallback order
src/lib/providers/visible.ts   One copy per cocktail across providers (pure)
src/lib/products/upc.ts        Barcode validation (pure, testable)
src/lib/products/classify.ts   Product title -> name, size, shelf (pure)
src/lib/products/upcitemdb.ts  UPCitemdb, the only file that fetches
src/lib/products/cache.ts      Barcode lookups, hits and misses alike
src/lib/products/quota.ts      What is left of the daily allowance
src/lib/providers/artwork.ts   Fetching and shrinking a drink's picture
src/lib/providers/images.ts    Picking a provider image size
src/lib/image-resize.ts        Shrinking a photo in the browser, pre-upload
src/lib/uploads.ts             Stored photos, resizing and thumbnails
src/lib/discover.ts            Cache-only matching, plus the explicit scan
src/actions/                   Server actions; the only callers of a provider
src/app/                       Routes
src/components/                UI
```

Two rules worth preserving:

1. **Nothing that renders a page may call a provider.** Pages may import the
   registry for labels and capabilities, but every network call goes through
   `src/actions/`, behind a button.
2. **Adding a provider means implementing `CocktailProvider`** and registering
   it. Nothing else in the app knows which service the data came from.

## Built with

Next.js 16 · React 19 · Prisma 7 + SQLite · Better Auth 1.7 · Tailwind CSS 4 ·
TypeScript 6, on Node 26 LTS. All stable releases — no betas or release
candidates.

The image is around 560 MB, most of it the Prisma CLI that applies migrations
on startup. It's bundled deliberately: it means the container brings its own
schema up to date and you never run a migration by hand.

## How AI is used

**In development.** Barback was written from an empty repository by Claude,
Anthropic's coding model, across one long interactive session. The code, the
comments and this documentation were all written by it. My part was deciding
rather than typing: what to build, how authentication should work, which
cocktail services to use, the license, and which third-party assets to
accept.

It is a personal project for my own bar, shared in case it is useful to
someone else. There is no automated test suite and it has not had an
independent security review — worth weighing before you expose an instance
to the internet.

**At runtime, there is no AI in Barback.** No model dependency, no inference
calls, no API keys for any AI service, no telemetry. Your inventory, your
recipes, your photos and your tasting notes live in a SQLite file on your own
disk and are never sent anywhere. The only outbound requests are the cocktail
and barcode lookups you press a button for and the optional daily update
check — see
[API lookups only happen when you ask](#api-lookups-only-happen-when-you-ask).

The longer version, including what gated the work, what did not, and the bugs
this approach produced, is in **[docs/AI-USAGE.md](docs/AI-USAGE.md)**.

## Not done yet

- **Sharing.** Everything is per-account and private; accounts cannot see each
  other's bars.
- **Email.** No invitation emails or self-service password resets, because the
  app sends no mail. The owner hands out credentials directly.

## Licensing

### Barback itself

**[GNU AGPL-3.0-or-later](LICENSE).** You may use, modify and redistribute
Barback, including commercially. In return:

- Keep the copyright and license notices — that is the credit requirement.
- If you distribute a modified version, publish your changes under the same
  license.
- **If you run a modified version as a network service, you must offer its
  source to the people using it.** This is the part that distinguishes AGPL
  from plain GPL, and it is the reason to choose it: it keeps improvements
  in the open even when nobody ships a binary.

Commercial use is allowed. Charging to host it is allowed. What is not
allowed is taking it private.

### Third-party code

Every package this build is made from is listed in the app under
**Settings → Open source**, with its version, license and full license text.
That page is generated from the installed dependency tree at build time by
`scripts/generate-licenses.mjs`, so it describes the exact image you are
running rather than whatever was true when someone last updated a document.

Regenerate it yourself at any time:

```bash
npm run licenses
```

At the time of writing that is 232 packages: 165 MIT, 26 ISC, 25 Apache-2.0,
and a handful of others. Two are worth knowing about specifically:

- **`@img/sharp-libvips`** is LGPL-3.0-or-later and *is* included in the
  runtime image. It is the libvips binary behind `sharp`, which Barback uses
  to resize photographs on upload and to make the smaller copies cards are
  served, and which Next.js uses for its own image optimization. It ships as
  a shared library, which is how practically every Next.js deployment works.
  The license text travels with it and is shown on the licenses page.
- **`lightningcss`** (MPL-2.0), **`elkjs`** (EPL-2.0) and **`caniuse-lite`**
  (CC-BY-4.0) are build-time only and are not present in the runtime image.

Because the list is generated during the build, the platform-specific native
packages it names are the ones for the platform you built on — Linux binaries
in the Docker image, not whatever your laptop uses.

### The photograph

The sign-in background is *Brown wooden shelf with bottles* by
[Edgar Chaparro](https://unsplash.com/@echaparro), from
[Unsplash](https://unsplash.com/photos/brown-wooden-shelf-with-bottles-Lwx-q6OdGAc).

It is used under the [Unsplash License](https://unsplash.com/license), which
grants an irrevocable, worldwide, non-exclusive right to use, copy and modify
the photo for free, commercially or otherwise, with **no permission and no
attribution required**. Barback credits the photographer anyway, on the
sign-in page and on the licenses page, because attribution is what keeps
photographers posting.

The license does not permit selling the photo without significant
modification, or compiling Unsplash photos to build a competing service.
Neither applies here. The file lives at `public/images/bar.jpg`, resized to
1600px and recompressed from the original; replace it with anything you like.

### The wordmark typeface

The "Barback" logo is set in **Retro Gastroll** by
[Arterfak Project](https://arterfakproject.com/product/retro-gastroll-free/).

Both the vendor's page and the license bundled with the font state it is
free with unlimited usage and unlimited copies, with one restriction: you may
not resell the font itself. Bundling it in an application is ordinary use and
is not resale. The license as supplied is at
`public/fonts/retro-gastroll-license.txt`, and the foundry offers a custom
license by email if you need something more explicit — worth doing if you
plan to redistribute Barback widely, since the terms are a short note rather
than a formal license and say nothing specific about embedding in software.

It is applied only to the wordmark, through its own `--font-logo` token.
Headings keep the serif stack: Retro Gastroll is a display face and would be
hard work at body sizes. Swap it by replacing the file and the `@font-face`
rule in `src/app/globals.css`.

### Outside services

Recipes and imagery come from [cocktail.glass](https://cocktail.glass/) by
default, or from [TheCocktailDB](https://www.thecocktaildb.com/) or
[API Ninjas](https://api-ninjas.com/api/cocktail) if you choose them, and only
when you ask. Barback keeps a local copy of cocktail.glass's catalog with the
site's permission.
Product details for a scanned barcode come from
[UPCitemdb](https://www.upcitemdb.com/). All of it is cached in your own
database, and each service has its own terms — the free tiers are for
non-commercial use. Get a production key from whichever you rely on before
putting an instance on the public internet.

None of them is ever told what is on your shelf. **Settings → Outside
services** lists each one in the app, with what it is sent and when.

## Credits

Recipe data and imagery: [cocktail.glass](https://cocktail.glass/),
[TheCocktailDB](https://www.thecocktaildb.com/) and
[API Ninjas](https://api-ninjas.com/api/cocktail). Barback credits whichever
provider a drink came from, on Discover and on each saved recipe.

Barcode product data: [UPCitemdb](https://www.upcitemdb.com/). Barcodes
themselves are read on your own device by
[barcode-detector](https://github.com/Sec-ant/barcode-detector) and
[zxing-cpp](https://github.com/zxing-cpp/zxing-cpp).

Sign-in photograph by [Edgar Chaparro](https://unsplash.com/@echaparro) on
Unsplash. Wordmark set in Retro Gastroll by
[Arterfak Project](https://arterfakproject.com/).

See [Licensing](#licensing) for the full picture. Inside the app,
**Settings → Outside services** lists every service Barback can contact, and
**Settings → Open source licenses** every package and its license text.
