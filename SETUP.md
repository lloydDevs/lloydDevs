# GitHub Wrapped setup

Run `node scripts/generate.mjs` to refresh the cards. It needs Node 18 or later and a signed-in `gh`.

## Put it on your profile

Push this folder to a public repo named exactly like your username (`lloydDevs/lloydDevs`). GitHub shows that repo's README on your profile.

## Turn on daily updates

The workflow runs at 00:15 Manila time. It needs a token that can see your private repos, because most of your work is there.

1. Create a classic token with the `repo` scope at https://github.com/settings/tokens
2. Add it to the profile repo under Settings > Secrets and variables > Actions, named `WRAPPED_TOKEN`.

Without the token, the workflow stops and the existing cards stay as they are.

## Change the text

Edit `config.json`:

- `tagline`: `"auto"` lists your top three languages. Any other text is shown as written.
- `width`: card width on your profile. `"100%"` fills the README column; a number such as `600` sets it in pixels.
- `links`: shown under the first card, for example `{ "LinkedIn": "https://...", "Email": "mailto:..." }`.
- `year`: `"auto"` follows the current year. Use a number such as `2026` to freeze it.

Text outside the `wrapped` markers in `README.md` is never changed.

## How the numbers are counted

- Contributions are your commits on default branches, plus pull requests and issues you opened, private repos included.
- Days and hours use the timezone in `config.json`.
- Languages are weighted by how many commits you made in each repo.
- Only totals are published. Private repo names never appear. The public star and repo counts cover your own public, non-fork repos.
