#!/bin/sh
# Makes the ZIP that Cra's "Add Plugin…" takes.
set -e
cd "$(dirname "$0")/../plugin"
mkdir -p ../dist
rm -f ../dist/github-enterprise-live-folder.zip
zip -X ../dist/github-enterprise-live-folder.zip manifest.json main.js icon.svg
