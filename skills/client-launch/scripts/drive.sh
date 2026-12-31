#!/bin/bash
# Put a launch kit (or one extra file) in your Google Drive, using a Google Workspace CLI.
# Set GWS_BIN to the CLI you use (default: gws on your PATH). It must accept the "drive files ..." calls below.
#   drive.sh check                               -> is the Google login working?
#   drive.sh upload <kit-dir> "<Folder name>"    -> create (or reuse) the folder, upload every numbered file, print the link
#   drive.sh add <folder-id> <file> [name]       -> add or replace one file in the folder
#   drive.sh share <folder-id>                   -> anyone with the link can view; confirms it opens signed-out
#   drive.sh list <folder-id>
set -euo pipefail
G="${GWS_BIN:-gws}"
j() { python3 -c "import json,sys; d=json.load(sys.stdin); $1"; }
check() { "$G" drive about get --params '{"fields":"user(emailAddress)"}' 2>/dev/null | j "u=d.get('user',{}).get('emailAddress'); print(u) if u else sys.exit(1)" 2>/dev/null \
  || { echo "Google login is missing or expired. Run:  $G auth login" >&2; exit 2; }; }
put() { # folder-id, local file, drive name. Replaces a file of the same name.
  local fid="$1" f="$2" n="$3" old
  old=$("$G" drive files list --params "{\"q\":\"'$fid' in parents and name='$n' and trashed=false\",\"fields\":\"files(id)\"}" 2>/dev/null | j "print(' '.join(x['id'] for x in d.get('files',[])))")
  ( cd "$(dirname "$f")" && "$G" drive files create --json "{\"name\":\"$n\",\"parents\":[\"$fid\"]}" --upload "$(basename "$f")" --params '{"fields":"id"}' 2>/dev/null | j "print('  up', '$n') if d.get('id') else (print('  FAILED $n', d.get('error')), sys.exit(1))" )
  for o in $old; do "$G" drive files update --params "{\"fileId\":\"$o\"}" --json '{"trashed":true}' >/dev/null 2>&1 || true; done
}
list() { "$G" drive files list --params "{\"q\":\"'$1' in parents and trashed=false\",\"fields\":\"files(name,size)\",\"orderBy\":\"name\"}" 2>/dev/null | j "[print('  ',f['name'],f.get('size','')) for f in d['files']]"; }
cmd="${1:-}"; shift || true
case "$cmd" in
  check) check ;;
  upload)
    kit="${1:?kit dir}"; name="${2:?folder name}"; check >/dev/null
    fid=$("$G" drive files list --params "{\"q\":\"name='$name' and mimeType='application/vnd.google-apps.folder' and trashed=false\",\"fields\":\"files(id)\"}" 2>/dev/null | j "f=d.get('files',[]); print(f[0]['id'] if f else '')")
    [ -n "$fid" ] || fid=$("$G" drive files create --json "{\"name\":\"$name\",\"mimeType\":\"application/vnd.google-apps.folder\"}" --params '{"fields":"id"}' 2>/dev/null | j "print(d['id'])")
    for f in "$kit"/[0-9][0-9]-*; do [ -f "$f" ] || continue; case "$f" in *.md) continue;; esac; put "$fid" "$f" "$(basename "$f")"; done
    list "$fid"; echo "FOLDER_ID=$fid"; echo "LINK=https://drive.google.com/drive/folders/$fid" ;;
  add) fid="${1:?folder id}"; f="${2:?file}"; check >/dev/null; put "$fid" "$f" "${3:-$(basename "$f")}"; list "$fid" ;;
  share)
    fid="${1:?folder id}"; check >/dev/null
    "$G" drive permissions create --params "{\"fileId\":\"$fid\"}" --json '{"role":"reader","type":"anyone"}' >/dev/null 2>&1
    "$G" drive files get --params "{\"fileId\":\"$fid\",\"fields\":\"permissions(type,role)\"}" 2>/dev/null | j "ok=any(p['type']=='anyone' and p['role']=='reader' for p in d.get('permissions',[])); print('shared: anyone with the link can view' if ok else 'NOT SHARED'); sys.exit(0 if ok else 1)"
    echo "signed-out check: $(curl -sL -m 20 -o /dev/null -w '%{http_code}' "https://drive.google.com/drive/folders/$fid")  (200 = opens)"
    echo "LINK=https://drive.google.com/drive/folders/$fid" ;;
  list) list "${1:?folder id}" ;;
  *) sed -n 2,9p "$0"; exit 1 ;;
esac
