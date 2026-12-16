# Contributing

Start with a GitHub issue and a feature branch from main. Write a conventional commit for each coherent change. Link the issue to the pull request and describe how to reproduce the result.

Run `npm ci`, `npm run check`, `npm test`, `npm run e2e` and `npm run build` before merging. The browser suite uses Chrome with fixture data. Refresh both screenshots if the layout changes. Use a separate Supabase project and Discord channel for integration development.

Treat URLs containing webhook tokens, database credentials, Vault contents and authenticated browser sessions as secrets. Keep credentials out of screenshots, issues, commits and build logs.
