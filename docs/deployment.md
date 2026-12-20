# Production setup

Connect the private GitHub repository to Vercel as a Next.js project with main as its production branch. Use the owner's GitHub noreply email for local commits to keep deployment attribution consistent.

## Supabase

1. Create a project and run the migrations in timestamp order. They use pg_cron, pg_net and Vault. For a fork, set the initial owner to your own permanent GitHub ID and login.
2. Generate two independent 32-byte random hexadecimal values for DATABASE_TOKEN and CRON_SECRET. Compute the SHA-256 digest of the exact UTF-8 text of DATABASE_TOKEN locally. Insert only the lowercase hexadecimal digest into private.notifier_keys (digest). The six tables enforce row-level security and check a server-only request header.
3. Set the Supabase Auth Site URL to the production origin. Allow the exact redirect URL `https://YOUR_HOST/auth?callback=1`. Use a separate development project with `http://localhost:3000/auth?callback=1` for local sign-in.
4. Register a GitHub OAuth application with the provider callback `https://PROJECT_REF.supabase.co/auth/v1/callback`. Add the client ID and secret to Supabase Auth → Providers → GitHub. Enable the provider and check the owner can sign in.

## Vercel

Set the five variables listed in .env.example for production. Use SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY from the project, DATABASE_TOKEN and CRON_SECRET from the previous step, and DISCORD_WEBHOOK_URL from the intended Discord channel. Keep these values out of preview deployments. Redeploy after credential changes.

## Activation

Verify the owner session, all enabled contest sources, Discord connection and preview text. In Supabase Vault store the HTTPS production origin without a trailing slash as notifier_url and the matching CRON_SECRET as notifier_secret. The contest-notifier job checks every minute and invokes the protected endpoint when due. Pause automation under Settings before changing a live integration.

## Operations

Check History for outcomes. For missed deliveries inspect cron.job_run_details, net._http_response and Vercel function logs. A successful database tick alone does not establish delivery. Check Discord before retrying uncertain deliveries. Rotate a webhook by replacing its production environment variable and redeploying. For a database token change, add the new digest, deploy and verify the replacement before removing the old digest.

Merge a passing pull request, verify production and tag the release. Roll back by promoting the previous working Vercel deployment. Pause automation before incompatible schema changes.


## Upgrading from v1.1

Apply `supabase/migrations/20261220000000_platform_filters.sql` before promoting the app. It adds three disabled flags without changing current selections. Leave the OAuth callback, environment variables, Vault and cron job unchanged. Verify the schedule in /admin. Check /api/contests for each platform's status and confirm anonymous admin requests return 403. Preview deployments block delivery. To roll back, promote the previous deployment and leave the extra columns in place with the new flags disabled.
