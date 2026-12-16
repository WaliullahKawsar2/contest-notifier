---
name: Contest Notifier
description: The v1.1.0 design direction for the Discord contest administration console.
colors:
  background: "#0C0E10"
  surface: "#15181B"
  foreground: "#F1F4F6"
  muted: "#A2A9B2"
  border: "#282D32"
  primary: "#BCFA74"
  primary-foreground: "#14230A"
  warning: "#FFBC77"
  destructive: "#FF9898"
  codeforces: "#8BBCFF"
  atcoder: "#FFB878"
typography:
  heading:
    fontFamily: Geist
    fontSize: 2rem
    fontWeight: 600
  body:
    fontFamily: Geist
    fontSize: 0.9375rem
    fontWeight: 400
---

# Contest Notifier

## Overview

An administrator should be able to answer three questions at a glance. Which contest starts next? When will the channel hear about it? Has anyone already posted today?

Keep the radio mark, lime accent and dark surfaces. Borrow Linear's compact navigation, Vercel's type hierarchy and Raycast's keyboard feedback. Give the schedule the most space. The [audit and implementation checklist](docs/ui-audit.md) distinguish this target from the shipped v1.0.0 interface.

## Colors

Dark is the default. Offer a light theme in Settings and remember it on the current device. Apply the saved theme before first paint. Use semantic CSS variables for shadcn components, charts, native controls and dialogs.

| Role | Dark | Light |
| --- | --- | --- |
| Page / surface | #0C0E10 / #15181B | #F5F7F4 / #FFFFFF |
| Text / secondary | #F1F4F6 / #A2A9B2 | #172019 / #526057 |
| Divider / control outline | #282D32 / #727D85 | #DFE5DE / #788479 |
| Primary fill / label | #BCFA74 / #14230A | #BCFA74 / #14230A |
| Focus / success text | #BCFA74 | #35601C |
| Warning / error text | #FFBC77 / #FF9898 | #814800 / #AC2834 |
| Codeforces / AtCoder text | #8BBCFF / #FFB878 | #195AAD / #8A460A |

Pair every status with text and a recognizable icon. Use a neutral surface for cached data, amber for unconfirmed delivery and red for a failed operation. Reserve large lime fills for the primary action. Use full platform names beside the CF and AC badges.

## Typography

Use locally bundled Geist Sans with system fallbacks. Set page titles to 32/40 px on desktop and 26/32 px on phones, section titles to 18/24 px, body text to 15/23 px and secondary labels to 14/20 px. Use tabular numerals for changing times and counts. Keep AM or PM with the time and let long contest titles wrap. Show the date and BDT wherever a time could be ambiguous.

## Layout

- Use a 4 px spacing unit, 16 px between related controls and 24 px between sections. Center a content column up to 1200 px wide.
- At 1024 px and above, use a 232 px sidebar that collapses to a 64 px icon rail. Retain visible names in tooltips, accessible labels and an active indicator. Remember the choice locally.
- Below 1024 px, use a menu button and a labeled navigation sheet with the same five destinations. Below 640 px, stack panels, use 16 px gutters and keep Notify Now in the main reading order. Avoid persistent overlays covering focused controls.
- Start Overview with the channel, next contest and delivery schedule. Put the agenda directly below, followed by recent activity. Keep useful dates visible without hover. Give schedule changes and manual delivery their own confirmation paths.

## Elevation & Depth

Use quiet dividers between rows. Reserve borders for sections and control boundaries. Use shadows only for floating elements. A dimmed dialog backdrop should leave the channel context recognizable.

## Shapes

Use 8 px control corners, 12 px panels and 16 px dialogs. Use 18 px Lucide icons, 44 px touch targets and a 2 px focus ring with a 2 px offset. Keep destructive actions away from primary buttons.

## Components

Use the local Button primitive as the starting point. Adopt shadcn patterns incrementally and map their colors to the table above. Preserve native form semantics and accessible titles. The repository currently lacks a shadcn registry configuration.

| Surface | Behavior |
| --- | --- |
| Login | Radio mark, one short line about restricted access, Continue with GitHub and an actionable error. Distinguish denied access from a service outage. |
| Next contest | Show title, platform, absolute start time and a minute-resolution countdown derived from the same start timestamp. Recalculate on tab resume and at the start boundary. Keep future contests visible on quiet days. |
| Agenda and calendar | Default to a chronological agenda. A month view marks matching dates with counts. Selecting a date filters the list in Dhaka time. Provide Today, previous and next controls, keyboard navigation and a list alternative. Distinguish missing schedule data from zero matches. |
| Preferences | Group labeled checkboxes by platform. Show selection counts, Select all and Clear all. Disabling a platform preserves selections. Show pending edits with Save and Discard. |
| Settings | Show the BDT time, next effective run, automation switch and empty-day option together. Explain that manual sends remain available when paused. |
| Preview and Notify Now | Render the signed message as a Discord-style preview with readable bold headings and links. Offer exact source text. Show channel, count, cached-data warning, earlier delivery and expiry. Preview alone cannot send. Require explicit Send to Discord, lock while pending and offer a fresh preview after expiry. |
| History | Search the most recent 500 records. Show status, time, actor and trigger, with expandable message details. Include a direct history link for uncertain sends. |
| Administrators | Identify the owner. Only the owner sees account management actions. Confirm removal with the GitHub handle in a labeled dialog. Preserve the audit trail. |

Use skeletons on initial load, keep the last known list during refresh and show pending feedback on the relevant button. Announce a single concise result using a polite status region. Keep failures visible until dismissed or resolved. Restore focus on dialog close. Use 120–180 ms opacity and transform transitions. Disable motion and animated skeletons when reduced motion is requested.

## Do's and Don'ts

- Show the next contest and next notification separately. A contest before the scheduled cutoff can appear in the agenda while being excluded from the digest.
- Preserve the signed preview, recipient, filters and delivery rules. Never derive a send payload from rendered HTML.
- Keep countdown updates silent for screen readers. Announce meaningful changes once.
- Preserve unsaved edits when switching sections or ask before discarding them.
- Avoid color-only status, automatic sends on preview, hidden-only navigation and repeating a failed delivery without review.
