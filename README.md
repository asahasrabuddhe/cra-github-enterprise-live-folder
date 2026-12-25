# GitHub Enterprise live folder for Cra

A live folder for [Cra](https://github.com/crabrowser/cra) that shows your open pull requests from a GitHub Enterprise Server.

It shows:

- pull requests you opened
- pull requests waiting for your review
- pull requests waiting for a review from you or one of your teams
- pull requests assigned to you, if you turn it on
- pull requests that mention you, if you turn it on

Turn each list on or off in the folder's menu, under Pull Requests. **Limit per List** there sets how many pull requests each list reads: 25, 50, 100 or 200. It starts at 100. Each list reads the most recently updated ones, and the folder shows the newest pull requests first.

For github.com, use the GitHub live folder that comes with Cra.

## Install

1. Download `github-enterprise-live-folder.zip` from the [latest release](https://github.com/asahasrabuddhe/cra-github-enterprise-live-folder/releases/latest).
2. In Cra, open Settings, go to Extensions and choose **Add Plugin…**, pick the ZIP and confirm with **Add Plugin**.
3. Switch to a space whose profile is signed in to your server.
4. Run **New GitHub Enterprise Live Folder** from the command bar and enter your server's address.

To update, remove the plugin and add the new ZIP. Your folders and tabs stay.

## Limits

- It reads the HTML of the server's `/pulls` page, so a server upgrade can break it. If the plugin can't read the page, the folder shows an error and keeps the items it had.
- It was written against GitHub Enterprise Server 3.20. Other versions are untested.
- Cra ends a refresh after 30 seconds. The folder then keeps its items and shows "Failed to update: unexpected GitHub Enterprise response", the same error as for a page it can't read. If you see it with long lists or a slow server, choose a lower limit first.
- It does not show CI status.
- It does not show which pull requests are drafts. Cra 1.0.4 shows that only for github.com.

The plugin only makes GET requests, and only to the address you enter.

## Development

The plugin is written in TypeScript, in `plugin/main.ts`. Cra loads plain JavaScript, so the build makes the `main.js` in the ZIP. Run `npm ci --ignore-scripts` once to install TypeScript, the only dependency.

`scripts/check.sh <path to a Cra checkout>` runs the same plugin checks as CI. It needs macOS, Xcode or its Command Line Tools, and Node (tested on 24).

- The tests run the plugin in Cra's sandboxed helper, built from that checkout. The test pages are made up.
- Cra's own code then reads the ZIP and the plugin's answers.

`npm test` alone is quicker. It builds the plugin and uses the helper inside `/Applications/Cra.app`.

CI tests against a fixed version of Cra. Every Monday it also tests against Cra's latest release, so many changes in Cra that would break the plugin show up as a failed run.

## Releasing

1. Set the new version in `plugin/manifest.json`, run `npm version <version> --no-git-tag-version` to set it in `package.json` and `package-lock.json`, and merge it to `main`.
2. Tag that commit, for example `v0.1.1`, and push the tag.
3. The Release workflow tests the tag, then makes a draft release with the ZIP. Replace the generated notes and publish it.

To check that a ZIP came from this repo's workflow, run `gh attestation verify github-enterprise-live-folder.zip --repo asahasrabuddhe/cra-github-enterprise-live-folder`.

## License

[MIT](LICENSE). Parts are adapted from [Cra](https://github.com/crabrowser/cra), also MIT. Its license is in [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
