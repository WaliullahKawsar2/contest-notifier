# Contest Notifier UI audit and v1.1.0 checklist

Reviewed v1.0.0 at commit `627feb1` against the [desktop](dashboard-1366.png) and [mobile](dashboard-390.png) fixtures, component tests, dashboard code and admin API. The screenshots use sample data. This review does not establish full WCAG compliance or measured production latency.

## Assessment

| Area | Score out of 4 | Evidence |
| --- | ---: | --- |
| Accessibility | 2 | Labeled switches and a native dialog are present. The dismiss button lacks a name, and the owner field relies on placeholder text for its visible instruction. |
| Performance | 2 | The first render waits for a webhook check and loads up to 500 deliveries and 100 audit entries, even on Overview. |
| Theming | 1 | Three CSS variables coexist with fixed colors, a dark-only color scheme and repeated Arial declarations. |
| Responsive layout | 3 | Both checked widths fit the viewport. Five wrapped phone navigation buttons occupy two rows. |
| Interaction consistency | 2 | Shared pending and message state makes an unrelated operation look like a refresh and gives failures a success treatment. |

**10/20.** Prioritize the ability to trust delivery status and retain edits. Keep the existing signed confirmation, manual-send lock, platform labels, chronological ordering and native history disclosure.

## First changes

| Priority | Finding and impact | Acceptance test |
| --- | --- | --- |
| High | The section handler resets preferences and settings from saved data. An admin can lose a draft without warning. | Edit a filter or time and switch sections. Preserve the draft or offer Stay and Discard. A canceled change must leave the stored schedule intact. |
| High | The shared green status banner reports both success and uncertain delivery. A mistaken retry could post twice. | Simulate a timeout. Keep an explicit warning and a History link visible. Never send a second request automatically. Confirm success only after acknowledgement. |
| High | The overview can show zero while sources are loading. Refresh and delivery use the same busy flag. | Delay one feed. Show pending or cached status and the correct action indicator. Verify fresh zero, unavailable and paused states separately. |
| Medium | The preview shows raw Markdown and closes before the send finishes. The server rejects expired signatures. | Show readable content and exact text from the same signed parts. Verify an expired preview can be refreshed, repeated clicks send once and Cancel sends nothing. |
| Medium | The initial admin request waits on unrelated history and webhook work. | Load overview data first, defer full history and audit data to their sections and show an independent connection check. Keep all authorization server-side. |
| Medium | The icon-only dismiss button, keyboard focus and narrow navigation need attention. | Name the dismiss button. Tab through every section and dialog. Escape restores focus. Verify touch targets, long names, reduced motion and zoom. |

## Delivery order

1. Establish [design tokens](../DESIGN.md), the navigation shell, GitHub login, status feedback and unsaved-change handling. Keep GitHub access control and administrator roles unchanged.
2. Add the next-contest countdown, calendar and agenda. Use existing saved filters and BDT boundaries. Test an exact 5 PM start, a contest before the cutoff, simultaneous contests, midnight rollover and resuming a suspended tab.
3. Refine Discord preview, notification history, settings and owner controls. Cover stale results, prior sends, no matches, multi-part messages and delivery failures with local fixtures. Preserve the webhook payload and schedule.
4. Verify at 320, 390, 768, 1024 and 1366 px, with both themes and 200% zoom. Include a long sponsored title, empty schedules, setup failures and the owner and admin views. Verify focus order, screen reader output and no page-level horizontal scrolling.
5. Run type checks, component tests, browser layout tests and a production build. Review fixture screenshots before updating them. Review a preview deployment with synthetic data, then release separately from this documentation.

## Working agreements

Use Impeccable for critique, Frontend Design for hierarchy, UI UX Pro Max for interaction details, shadcn for accessible component patterns and Web Design Guidelines for final review. When recommendations differ, keep the approved product behavior and the tokens in DESIGN.md. Keep the server as the authority for scheduled and manual delivery. Do not initialize or replace the component library during an audit.
