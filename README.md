# GitHub Enterprise live folder for Cra

A live folder for [Cra](https://github.com/crabrowser/cra) that shows your open pull requests from a GitHub Enterprise Server.

It shows:

- pull requests you opened
- pull requests waiting for your review
- pull requests waiting for a review from you or one of your teams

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
- Each list stops at the 100 most recently updated pull requests.
- It does not show CI status.
- It does not show which pull requests are drafts. Cra 1.0.4 shows that only for github.com.

The plugin only makes GET requests, and only to the address you enter.

## Development

`npm run package` makes `dist/github-enterprise-live-folder.zip`.

`npm test` needs Node (tested on 24) and Cra. It runs the plugin in the sandboxed helper inside `/Applications/Cra.app`. Set `CRA_PLUGIN_HOST` to use another build's `CraPluginHost`. The test pages are made up.

## License

[MIT](LICENSE)
