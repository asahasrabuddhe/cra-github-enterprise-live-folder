#!/bin/sh
# Runs the plugin checks against a checkout of Cra's source. CI runs this same script.
# Usage: scripts/check.sh <path to a Cra checkout>
set -eu
CRA_SOURCE=$(cd "${1:?Usage: scripts/check.sh <path to a Cra checkout>}" && pwd)
export CRA_SOURCE
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

xcrun swiftc -swift-version 5 "$CRA_SOURCE/Sources/CraPluginHost/main.swift" -framework JavaScriptCore -o "$work/CraPluginHost"
export CRA_PLUGIN_HOST="$work/CraPluginHost"
npm test
npm run --silent package
node test/answers.mjs "$work"
swift run --package-path test/cra-check cra-check "$PWD/dist/github-enterprise-live-folder.zip" "$work/describe.json" "$work/refresh.json"
