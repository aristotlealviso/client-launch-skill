# client-launch

A Claude Code skill that takes a finished client website from private preview to launched, and builds the pack the client needs on launch day.

Building the site is most of the work, but the last stretch is where things get dropped: the domain, the switch from preview to public, something the client can post, and a short agreement. This skill has Claude do those in stages and check each one.

## What it makes

- **A domain shortlist.** Thirty to forty-five candidates checked against the registries, with list prices, cut to the best ten that are open.
- **A shoutout kit.** Two share graphics (square and story), a vertical scroll video of the site, and a START-HERE PDF with captions the client can copy and how to credit you.
- **A one-page service agreement** from a plain-language template.
- **A shared Drive folder** with the kit in it, and one link to send.
- **The go-live changes and a check script** that confirms the real domain is fully live: secure address, redirects, sitemap, no leftover preview notes, no noindex.
- **The texts you send.** You send them; the skill never does.

## Who it's for

Freelancers and small studios who build sites for clients and want launch day to be the same checked routine every time.

## What's in here

```
skills/client-launch/
  SKILL.md                    the stages Claude follows
  config.example.md           your credit line, tags and hosting (copy to config.md)
  scripts/domains.sh          registry lookup and list prices
  scripts/capture.mjs         stills and a vertical scroll video of a site
  scripts/render.mjs          share graphics and the START-HERE PDF
  scripts/drive.sh            upload and share a kit folder
  scripts/golive-check.sh     is the real domain fully live?
  templates/card.html         the share graphic layout
  templates/kit.example.json  a made-up kit
  templates/agreement.example.md
```

## Requirements

- [Claude Code](https://claude.com/claude-code)
- Node 18 or later, and Google Chrome installed (`playwright-core` drives it)
- `ffmpeg` for the scroll video
- `curl`, `dig`, `openssl` and `python3` for the shell scripts
- Optional: a Google Workspace command-line tool for the Drive stage (set `GWS_BIN`)
- Optional: the Netlify CLI for the go-live commands as written; other hosts work with their own commands

## Install

```bash
git clone https://github.com/aristotlealviso/client-launch-skill.git
cp -R client-launch-skill/skills/client-launch ~/.claude/skills/client-launch
cd ~/.claude/skills/client-launch && npm install
cp config.example.md config.md
```

Then fill in `config.md`.

## Run it

In Claude Code:

```
/client-launch Delta Roofing domains
/client-launch Delta Roofing kit
/client-launch Delta Roofing go-live
```

With no stage, it reads the client's README, says which stages are done, and does the next ones.

The scripts also run on their own:

```bash
bash scripts/domains.sh deltaroofing.com deltaroofs.com
node scripts/capture.mjs https://example.com ./kit
node scripts/render.mjs ./kit
bash scripts/golive-check.sh example.com /about.html
```

## Worked example

`templates/kit.example.json` is an invented roofer, Delta Roofing, with a site built by an invented studio. Copy it to a kit folder as `kit.json`, run `capture.mjs` against any site, then `render.mjs`, and you get the two graphics and the PDF. Every name and address in it is made up.

## Safety rules built in

- No production deploy until you say "go live" for that site.
- You buy domains and send messages. The skill never enters payment details or passwords.
- The renderer refuses dollar amounts and em dashes in a kit.
- A kit says "live" only after the check script passes.

## License

MIT. See [LICENSE](LICENSE).

Built by Ace Alviso, Jubilee AI Solutions, https://jubilee-solutions.com
