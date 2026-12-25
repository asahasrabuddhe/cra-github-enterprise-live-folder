# Security

Please report a vulnerability privately, through [Report a vulnerability](https://github.com/asahasrabuddhe/cra-github-enterprise-live-folder/security/advisories/new). Do not open a public issue.

Only the latest release gets fixes.

The plugin runs in Cra's sandbox. It has no access to files or cookies, and it holds no token. Cra sends its requests through the signed-in session of the folder's space, only to the address you entered.
