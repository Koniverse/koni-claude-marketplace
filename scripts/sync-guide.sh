#!/usr/bin/env bash
# Copies the integration guide of Koni-ID into the koni-id plugin, from the SDK's package on npm.
#
#   scripts/sync-guide.sh            the latest version
#   scripts/sync-guide.sh 0.1.0      one version
#
# Needs npm, and read access to Koniverse/Koni-ID: the commit of a version is that of its tag there.
set -euo pipefail

package='@koniverse/koni-id-sdk'
repository="${KONI_ID_REPOSITORY:-git@github.com:Koniverse/Koni-ID.git}"
guide="$(cd "$(dirname "$0")/.." && pwd)/plugins/koni-id/guide"

fail() {
  echo "sync-guide: $1" >&2
  exit 1
}

version="$(npm view "$package@${1:-latest}" version)"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "'${1:-latest}' is not one released version."
integrity="$(npm view "$package@$version" dist.integrity)"

tag="sdk-v$version"
# An annotated tag has a second line, ending in ^{}, with the commit it is on.
commit="$(git ls-remote "$repository" "refs/tags/$tag" "refs/tags/$tag^{}" | tail -n 1 | cut -f 1)"
[[ -n "$commit" ]] || fail "$repository has no tag $tag."

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
# npm checks the file against its integrity.
(cd "$work" && npm pack --silent "$package@$version" >/dev/null && tar -xzf ./*.tgz)
[[ -s "$work/package/INTEGRATION.md" ]] || fail "$package@$version has no INTEGRATION.md."

mkdir -p "$guide"
cp "$work/package/INTEGRATION.md" "$guide/INTEGRATION.md"
chmod 644 "$guide/INTEGRATION.md"
cat >"$guide/SOURCE.md" <<SOURCE
# Where the guide comes from

\`INTEGRATION.md\` is an exact copy of the guide in the SDK's package. Do not edit either file: run \`scripts/sync-guide.sh\` in the marketplace repository.

| | |
| --- | --- |
| Package | \`$package\` |
| Version | \`$version\` |
| Integrity | \`$integrity\` |
| Koni-ID tag | \`$tag\` |
| Koni-ID commit | \`$commit\` |
SOURCE
echo "The guide is the one of $package $version ($commit)."
