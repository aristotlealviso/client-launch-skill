#!/bin/bash
# Check candidate domains against the registries and print current list prices.
# usage: domains.sh name1.com name2.org ...   (or: domains.sh < names.txt)
# 404 at the registry = no record = open. 200 = taken. Anything else = unknown, say so.
set -uo pipefail
names=("$@"); if [ ${#names[@]} -eq 0 ]; then while read -r l; do [ -n "$l" ] && names+=("$l"); done; fi
[ ${#names[@]} -gt 0 ] || { echo "usage: domains.sh name1.com name2.org ..." >&2; exit 1; }
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
curl -s -m 30 -X POST https://api.porkbun.com/api/json/v3/pricing/get -o "$TMP/pb.json" || true
curl -sL -m 30 https://cfdomainpricing.com/prices.json -o "$TMP/cf.json" || true
price() { python3 - "$1" "$TMP" <<'PY'
import json,sys
tld,tmp=sys.argv[1],sys.argv[2]; out=[]
try:
    c=json.load(open(tmp+'/cf.json')).get(tld)
    if c: out.append(f"Cloudflare ${c['registration']}/yr (renews ${c['renewal']})")
except Exception: pass
try:
    p=json.load(open(tmp+'/pb.json'))['pricing'].get(tld)
    if p: out.append(f"Porkbun ${p['registration']} first yr (renews ${p['renewal']})")
except Exception: pass
print('; '.join(out) or 'no list price found')
PY
}
printf "%-34s %-9s %s\n" DOMAIN STATUS "LIST PRICE (not a checkout quote)"
for d in "${names[@]}"; do
  d=$(echo "$d" | tr 'A-Z' 'a-z'); tld="${d##*.}"; sure=1
  case "$tld" in
    com|net) u="https://rdap.verisign.com/$tld/v1/domain/$d" ;;
    org) u="https://rdap.publicinterestregistry.org/rdap/domain/$d" ;;
    *) u="https://rdap.org/domain/$d"; sure=0; sleep 4 ;;
  esac
  c=$(curl -sL -m 15 -o /dev/null -w "%{http_code}" "$u")
  ns=$(dig +short NS "$d" 2>/dev/null | head -1)
  if [ "$c" = "200" ] || [ -n "$ns" ]; then s="TAKEN"
  elif [ "$c" = "404" ] && [ "$sure" = "1" ]; then s="open"
  elif [ "$c" = "404" ]; then s="open?"   # other endings: lookup less reliable, may be premium
  else s="unknown($c)"; fi
  printf "%-34s %-9s %s\n" "$d" "$s" "$(price "$tld")"
done
echo
echo "open  = no registry record and no DNS, checked $(date +%Y-%m-%d). open? = unconfirmed ending, may be premium."
echo "Netlify's own price shows only after sign-in (Domains > Add or register domain)."
