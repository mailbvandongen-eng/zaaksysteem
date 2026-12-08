#!/usr/bin/env bash
# Meet de openbare stations van de ketenkaart en zet status.json op de branch 'status'.
# Draait op Bobs server elk kwartier (systemd: ketenkaart-meting.timer), naast de GitHub Action.
# Raakt de werkmap niet aan: alleen git-plumbing op een losse index.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp); idx=$(mktemp); trap 'rm -f "$tmp" "$idx"' EXIT
node tools/keten-check.mjs --bron server --out "$tmp"
git fetch -q origin '+refs/heads/status:refs/remotes/origin/status' || true
blob=$(git hash-object -w "$tmp")
if git rev-parse -q --verify refs/remotes/origin/status >/dev/null; then
    GIT_INDEX_FILE=$idx git read-tree refs/remotes/origin/status
    lease="--force-with-lease=status:$(git rev-parse refs/remotes/origin/status)"
else
    rm -f "$idx"; lease="--force"
fi
GIT_INDEX_FILE=$idx git update-index --add --cacheinfo "100644,$blob,status.json"
tree=$(GIT_INDEX_FILE=$idx git write-tree)
commit=$(GIT_AUTHOR_NAME=ketenkaart-controle GIT_AUTHOR_EMAIL=noreply@bobvindt.nl GIT_COMMITTER_NAME=ketenkaart-controle GIT_COMMITTER_EMAIL=noreply@bobvindt.nl \
    git commit-tree "$tree" -m "Ketenkaart: laatste meting")
git push -q $lease origin "$commit:refs/heads/status"
echo "status.json bijgewerkt ($(date -Is))"
