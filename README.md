# Contest Notifier

[Open the dashboard](https://contest-notifier-nu.vercel.app) · [Deployment guide](docs/deployment.md) · [Contributing](CONTRIBUTING.md) · [Mobile preview](docs/dashboard-390.png)

A daily Discord digest for Codeforces and AtCoder. The private console lets approved GitHub users choose contest categories, set the delivery time, preview a message and send an extra notification.

![Admin overview with sample contests](docs/dashboard-1366.png)

## Dashboard v1.1

The next contest countdown and next scheduled delivery use separate clocks in Bangladesh time. Select a calendar date to narrow the agenda, then use **Show all** to return to upcoming contests. On a phone, open the calendar beside the refresh button.

Switch sections without losing unsaved preferences or schedule edits. **Discard** resets that section. Previews use the saved filters. Check the rendered message or select **Source text** to inspect the exact signed content. Refresh an expired preview before sending.

The sidebar width and [light theme](docs/dashboard-light.png) are saved on this device. See the [design guide](DESIGN.md) and [v1.0 audit](docs/ui-audit.md) for the decisions behind the update.

## Daily operation

The default schedule is **5 PM in Asia/Dhaka**. The digest covers starts from the scheduled minute through the end of that calendar day. It includes Division 2, 3, 4, Educational and AtCoder Beginner contests by default. Combined rounds have a separate switch. Sponsored ABC events are recognized by contest ID.

- **Preferences** controls each platform and its contest categories. Save to apply changes.
- **Settings** controls the daily time, empty-day message and automation switch. A past time takes effect tomorrow. Automatic delivery runs at most once per local day.
- **Notify Now** uses the current instant, even while paused. Check the preview, then confirm within two minutes. A manual send leaves the scheduled run intact.
- **History** searches the last 500 delivery records. Expand a row to inspect the message. If a delivery is unconfirmed, check Discord before sending again.
- **Administrators** lets the owner approve GitHub usernames. Access is checked against the permanent GitHub ID on every admin request. The audit view shows the last 100 changes.

When there are no matches, the default message is `There is no contest today.` If a required source is unavailable, the app refuses to infer an empty day. Messages are sorted by start time and split at contest boundaries only when needed.

## Architecture

```mermaid
flowchart LR
  Admin -->|GitHub OAuth| Auth[Supabase Auth]
  Admin --> UI[Next.js dashboard]
  UI --> API[Vercel API routes]
  API --> Auth
  Cron[Supabase Cron] -->|Warmup and daily trigger| API
  API --> CF[Codeforces API]
  API --> AC[AtCoder schedules]
  API --> DB[(Supabase Postgres)]
  API -->|Confirmed or scheduled| Discord[Discord webhook]
```

The scheduler checks local time every minute in Postgres. It wakes the backend two minutes before delivery and retries missed triggers for ten minutes. The backend caches source data, reserves an execution ID before posting and records delivery status. Discord rate limits use the server's retry interval. An ambiguous network failure requires inspection to avoid duplicate messages.

## Local development

Use Node.js 24, npm and Chrome. Clone the private repository, run `npm ci`, then copy `.env.example` to `.env.local` and follow the [setup guide](docs/deployment.md). Run `npm run dev`. Without configuration, private access stays locked.

Run `npm test` for isolated component and engine tests. Set `LIVE_SOURCES=1` to check the two external scheduling sites. Run `npm run e2e` for desktop and mobile rendering with fixture data. These checks never send live Discord messages.
