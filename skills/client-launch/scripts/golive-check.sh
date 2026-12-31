#!/bin/bash
# After a production deploy: is the real domain fully live?
# usage: golive-check.sh <domain> [extra-path ...]     e.g. golive-check.sh example.com /about.html /book.html
set -uo pipefail
D="${1:?domain}"; shift || true; fail=0
row() { printf "%-6s %-44s %s\n" "$1" "$2" "$3"; }
code() { curl -sI -m 20 -o /dev/null -w '%{http_code} %{redirect_url}' "$1"; }
echo "DNS:  A $(dig +short A "$D" @1.1.1.1 | tr '\n' ' ') | www $(dig +short CNAME "www.$D" @1.1.1.1)"
r=$(code "https://$D/"); row "${r%% *}" "https://$D/" ""; [ "${r%% *}" = "200" ] || { fail=1; echo "  -> secure address not loading. Certificate may still be pending (it usually issues within about 30 minutes of DNS)."; }
r=$(code "https://www.$D/"); row "${r%% *}" "https://www.$D/" "${r#* }"
r=$(code "http://$D/"); row "${r%% *}" "http://$D/" "${r#* }"
for p in /sitemap.xml /robots.txt "$@"; do r=$(code "https://$D$p"); row "${r%% *}" "https://$D$p" ""; [ "${r%% *}" = "200" ] || fail=1; done
body=$(curl -s -m 20 "https://$D/")
left=$(echo "$body" | grep -c -iE 'noindex|private preview|to confirm|netlify\.app' || true)
echo "preview leftovers on home page: $left"; [ "$left" = "0" ] || fail=1
curl -sI -m 20 "https://$D/" | grep -qi 'x-robots-tag:.*noindex' && { echo "X-Robots-Tag noindex STILL SENT"; fail=1; }
curl -s -m 20 "https://$D/robots.txt" | grep -qiE '^Disallow: /$' && { echo "robots.txt STILL BLOCKS search"; fail=1; }
echo "$body" | grep -q 'rel="canonical"' || { echo "no canonical link on home page"; fail=1; }
og=$(echo "$body" | grep -oE 'og:image" content="[^"]+' | sed 's/.*content="//'); [ -n "$og" ] && echo "og:image $(code "$og" | cut -d' ' -f1) $og"
echo | openssl s_client -connect "$D:443" -servername "$D" 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | sed 's/notAfter=/certificate valid to: /'
[ $fail = 0 ] && echo "ALL PASS" || { echo "NOT FULLY LIVE"; exit 1; }
