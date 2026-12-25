#!/bin/sh
# Makes the ZIP that Cra's "Add Plugin…" takes. The same files always give the same ZIP.
set -eu
cd "$(dirname "$0")/.."
npm run --silent build
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp plugin/manifest.json dist/plugin/main.js plugin/icon.svg "$work"
cp LICENSE "$work/LICENSE.txt"
cp THIRD-PARTY-NOTICES.txt "$work"
chmod 644 "$work"/*
export TZ=UTC
touch -t 202601010000 "$work"/*
mkdir -p dist
zip=$PWD/dist/github-enterprise-live-folder.zip
rm -f "$zip"
cd "$work"
zip -X -q "$zip" manifest.json main.js icon.svg LICENSE.txt THIRD-PARTY-NOTICES.txt
