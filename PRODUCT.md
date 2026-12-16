# Contest Notifier

Approved GitHub administrators manage a daily Discord digest of Codeforces and AtCoder contests. The owner controls the allowlist. Administrators often check on a phone shortly before a contest, when sending twice or reporting an empty schedule incorrectly would confuse the group.

The default notification time is 5 PM Bangladesh time. Scheduled digests cover the configured cutoff through local midnight. Manual sends cover the rest of the current day and always require a fresh signed preview and confirmation. Pausing the scheduler leaves manual sending available. The recipient and credentials stay under server control.

The overview must distinguish the next contest, next notification, last confirmed delivery and data freshness. Keep server-side permissions, source selection and delivery guarantees intact as the interface evolves.
