---
name: client-launch
description: Take a finished client website from private preview to launched, and build the launch pack. Use for "launch kit", "shoutout kit", "pick a domain for [name]", "go live", "make the kit and agreement for [name]", or "do the launch steps for all my sites". Makes the domain shortlist, the go-live changes and checks, a shoutout kit (two share graphics, a vertical scroll video, a captions PDF), a one-page service agreement, a shared Drive folder, and the texts the user sends. Not for building the site.
argument-hint: "[client name or folder] [stage]"
---

# /client-launch: from private preview to launched, with the pack

The site is built and the client has said yes. What is left is a domain, the switch from preview to public, something the client can post, and a short agreement. This skill does those in stages and checks each one.

The user sends every message and buys every domain. You prepare, check, and hand over things ready to paste.

## Variables
input: $ARGUMENTS. A client name or folder, and optionally a stage (`domains`, `kit`, `agreement`, `drive`, `go-live`, `all`). With no stage, read the client's README, say which stages are done, and do the next ones.

Paths used below (relative to the user's project unless they say otherwise):
- `SKILL` = this skill's folder
- `CLIENT` = the client's folder (README, `site/`, a notes file)
- `KIT` = `$CLIENT/shoutout-kit`

## Before anything (every run)

1. Read [config.example.md](config.example.md), or the user's own `config.md` beside it, for their credit line, tags, Drive setup and hosting.
2. Read `$CLIENT/README.md` and the notes file. They should hold the preview link, the hosting project id, and anything the client asked to keep private.
3. **Stop if the client wants no public credit.** Then there is no "Site by" line, no shoutout kit and no shared folder. Tell the user and ask what they want instead.
4. **If the client has not seen the site yet**, you may build the pack, but every text you draft is for after they have. Say so.
5. Ask the user only what you cannot read. The usual questions, in one message:
   - The arrangement for the agreement (see stage D). Never guess a price.
   - Has the client picked a domain, or do they need a shortlist?
   - Anything about the credit that differs from the config.

## Rules for everything a client reads

- No prices in a kit, a caption or a shared folder.
- Nothing personal about the client beyond what their own site already says.
- No em dashes.

## Stage A. Domain shortlist

1. Write 30 to 45 candidates from the client's own handles, name, business name, and what they do. Prefer `.com`. Avoid names that could be confused with someone else's live site.
2. Check them:
   ```bash
   bash $SKILL/scripts/domains.sh name1.com name2.com name3.org
   ```
   `open` means no registry record and no DNS. `open?` (endings other than .com/.net/.org) is unconfirmed and may be premium: do not put those in the ten. `TAKEN` names that look like the client's own: open the site and tell the user what is there.
3. Pick the best ten that are `open`. Save `$CLIENT/domains.md` with a table (domain, why it fits, lowest list price, where) plus "also open", "taken" and "not confirmed" lists.
4. Say plainly: prices are list prices, not checkout quotes.
5. Give the user a text to paste (see Texts). When the client picks, record it in `domains.md` and the README.
6. **The user or the client buys the domain.** You never buy, and never enter payment details.

If the client already owns a domain, skip this stage.

## Stage B. Shoutout kit

1. `mkdir -p $KIT` and write `$KIT/kit.json`. Start from `$SKILL/templates/kit.example.json`.
   - `design`: take colours and fonts from the client's own site, so the graphic looks like their site. `bg` and `ink` need strong contrast; `accent_ink` is the text colour on the accent pill.
   - `headline`: `|` is a line break, `*word*` gets the accent colour. Default `The new site|is *live.*`
   - `domain`: the chosen domain, or `""` if none yet. `live`: `true` only when the site answers on that domain.
   - `credit`: from the config.
   - `captions`: write them in the client's own voice. Use `{domain}` where the address goes. Keep the credit sentence exact. Do not put praise in their mouth beyond "built it".
   - The renderer refuses em dashes and dollar amounts.
2. Capture and render:
   ```bash
   cd $SKILL
   node scripts/capture.mjs "<site url>" "$KIT" --peak "<css selector of the site's best scroll moment>"
   node scripts/render.mjs "$KIT"
   ```
   - Use the live domain if the site is live, else the preview link.
   - `--still-in "<hero selector>" --still-at 0.75` shoots the two stills partway through a pinned hero. Use it when the opening frame hides or blurs the subject.
   - `--peak` is optional. Without it the video is the first two screens only.
3. Optionally copy a headshot and a logo in as `04-headshot.jpg` and `05-logo.png` (paths in the config).
4. **Look at the results:** `01-share-square-1080.png`, `02-share-story-1080x1920.png`, and `work/video-check.jpg`. Check the screenshots are not mid-animation, text is readable, and nothing says "Private preview" or "to confirm". A preview site that still shows draft notes will show them in the video: say so, and re-run capture after go-live.
5. If `live` is false the PDF tells the client to wait. After go-live set `domain` and `live: true`, re-run both commands, and upload again.

Kit files: `00-START-HERE.pdf`, `01-share-square-1080.png`, `02-share-story-1080x1920.png`, `03-site-scroll-vertical.mp4`, `04-…`, `05-…`, later `06-service-agreement.pdf`. `kit.json` and `work/` stay on your machine.

## Stage C. Shared Drive folder

`drive.sh` wraps a Google Workspace command-line tool. Set `GWS_BIN` to the one you use. Any other way of sharing a folder works too; the stage is about the client getting one link.

```bash
bash $SKILL/scripts/drive.sh check
bash $SKILL/scripts/drive.sh upload "$KIT" "<Client Name> - Launch Kit"
bash $SKILL/scripts/drive.sh share <FOLDER_ID>
```

- `upload` reuses a folder of the same name and replaces files of the same name, so it is safe to run again.
- Record the folder link in the README.
- If `check` says the login is missing or expired, the user signs in themselves. Never ask for a password.
- Anything in a shared folder can be opened by whoever has the link. Say that when you add the agreement.

## Stage D. Service agreement

1. Ask the user for the arrangement if they have not said: `gift`, `pay-what-you-want`, `fixed` or `split`, and the price for the last two. Ask who holds the domain.
2. Fill in [templates/agreement.example.md](templates/agreement.example.md) and save it as `$CLIENT/service-agreement.md`, then make a one-page PDF of it. It has to match what was promised in the offer (hosting, edits, guarantees). The template is a plain-language starting point, not legal advice; the user is responsible for the wording.
3. Read the PDF text back. Confirm the client name, domain and arrangement. Show the user and list anything they should decide (legal names, credit wording).
4. Add it to the Drive folder:
   ```bash
   bash $SKILL/scripts/drive.sh add <FOLDER_ID> "<path>/service-agreement.pdf" 06-service-agreement.pdf
   ```
   A paid agreement shows the price. Before adding one to a link-shared folder, ask the user.

## Stage E. Go live

**Never deploy to production until the user says "go live" for this site in this conversation.** Buying the domain is not a go.

The commands below are for Netlify. On another host, do the same steps its way.

1. **Attach the domain** (after it has been bought):
   ```bash
   netlify api updateSite --data '{"site_id":"<id>","body":{"custom_domain":"<domain>","domain_aliases":["www.<domain>"]}}'
   ```
2. **Give the user the DNS records** to add at the registrar (they do this; you cannot). Take the current values from the host's domain settings page. Check with `dig +short A <domain> @1.1.1.1`.
3. **Say what going public means, then wait for the go.** List the open items in the notes file that will go out with your wording. Name any line that states a fact about the client which may no longer be true.
4. **Edit the site**, every page:
   - Remove `<meta name="robots" content="noindex…">`. Add `<link rel="canonical">` and `og:url` with the real domain.
   - Change `og:image` (and any other preview address) to `https://<domain>/…`.
   - Remove any "Private preview" note and every "to confirm" note. Keep real source links.
   - `robots.txt`: `Allow: /` plus a `Sitemap:` line. Add `sitemap.xml`. Drop any `X-Robots-Tag` header.
   - Home page JSON-LD: add `"url"`.
   - Footer credit, if the client agreed to one. Tell the user you added it.
   - Search the pages for `preview`, `confirm`, `noindex` and the preview host's name. Nothing should be left.
5. **Publish** from a clean copy of the site folder:
   ```bash
   OUT=$(mktemp -d) && cp -R "$CLIENT/site/." "$OUT"/ && cd "$OUT" && netlify deploy --no-build --dir . --site <id> --prod
   ```
   A site that deploys from a git repository ships by a push instead. Read its README.
6. **Check:**
   ```bash
   bash $SKILL/scripts/golive-check.sh <domain> /about.html /<other pages>
   ```
   It must end `ALL PASS`. If the secure address does not load, the certificate is still pending. Say the site is not ready to announce, check again later, and only then say it is live.
7. Say plainly what was not checked (a real phone, for example).
8. Re-run stage B capture and render with `live: true`, then stage C upload.
9. After launch every change is public at once. Wording changes are fine. A new claim or a structural change: confirm with the user first.

## Texts for the user to send

Put each in a fenced block so it can be copied. Match how they talk to that client. They send; you never do.

- **Domain choices:** the ten names numbered, a rough yearly cost for `.com`, your pick marked, one question if a lookalike domain is taken.
- **Site is live + kit:**
  ```
  Your site is live: https://<domain>

  Here's your launch kit: <folder link>

  Two graphics, a short video of the site, and captions you can copy. Open START-HERE first.
  ```
  Add "swap the old preview link for <domain>" if the client shared the preview anywhere.
- **Kit before launch:** same, with "hold off posting until I tell you it's live."

## Records (after each stage)

- `$CLIENT/README.md`: status line with the date, domain, folder link, and how to deploy now.
- The notes file: new questions on top; mark answered ones.
- Wherever the user tracks clients: the stage and the next step. Never an amount in a shared tracker.

## Doing several sites in one session

List the client folders, read each README, and show a table: client, stage, has domain, has kit, has agreement, credit allowed. Ask the stage D question for all of them at once. Then work one client at a time, finishing and checking each before the next.

## Hard rules

- The user buys domains and sends messages. No payment details, no passwords, ever.
- No production deploy without the user's "go live" for that site.
- Nothing claimed in a caption that the site does not already say.
- A kit says "live" only when `golive-check.sh` passes.
- Report what failed or was not checked. Never say "live" on a guess.

## Before saying it is done

- You looked at all three images (square, story, video check).
- `drive.sh list <FOLDER_ID>` shows every file, and `share` printed `200`.
- The agreement is one page and names the right client and domain.
- `golive-check.sh` ended `ALL PASS` (if the site was launched).
- The README and notes match what happened.
