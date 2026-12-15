#!/bin/sh
set -eu

script_dir=$(CDPATH= cd "$(dirname "$0")/.." && pwd)
data_file="$script_dir/../dynamic.json"
response_file=$(mktemp)
output_file=$(mktemp "$data_file.tmp.XXXXXX")
trap 'rm -f "$response_file" "$output_file"' EXIT HUP INT TERM

curl --fail --silent --show-error --location --retry 3 \
  --header 'Accept: application/vnd.github+json' \
  --header 'X-GitHub-Api-Version: 2026-03-10' \
  --header 'User-Agent: pycodeupdate-dynamic-updater' \
  'https://api.github.com/repos/pycodeupdate/pycodeupdate' \
  > "$response_file"

stars=$(jq -er '
  if type == "object" and
    (.stargazers_count | type == "number" and . >= 0 and floor == .)
  then .stargazers_count
  else error("invalid stargazers_count in GitHub response")
  end
' "$response_file")

jq -e 'type == "object"' "$data_file" > /dev/null
jq --argjson stars "$stars" '.stars = $stars' "$data_file" > "$output_file"
mv "$output_file" "$data_file"
