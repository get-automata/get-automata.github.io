# Time

Schedules and delays. Two triggers and one node, none of which needs a
connection.

::: warning Schedules live in this process
A cron or interval trigger is a timer in the server that holds it. Occurrences
missed during a restart are **not backfilled**, and a schedule is not durable
storage — if the process is down at 03:00, 03:00 did not happen.
:::

## Nodes

### Cron {#time-cron}

<NodeDetail type="time.cron" />

Both cron triggers are `exclusive`: one instance holds the schedule through a
[lease](/guide/triggers#more-than-one-instance), so two servers do not both
fire it.

`timezone` matters for anything scheduled by wall-clock — "every weekday at
09:00" means something different in two places, and twice a year it means
something different in one.

### Interval {#time-interval}

<NodeDetail type="time.interval" />

The trigger that most needs the activate/deactivate half of the contract: the
timer exists outside any execution and has to be claimed on publish and
released on archive.

`runOnActivate` fires once immediately instead of waiting a full interval —
useful for a long period you do not want to wait out while testing.

### Wait {#time-wait}

<NodeDetail type="time.wait" />

Pauses the run. It holds the execution open rather than scheduling a
continuation, so a long wait is a long-lived run — and a restart part-way
through one is a run that gets [recovered](/guide/executions#interrupted-runs),
not a wait that resumes where it was.

Fine for seconds. Not the way to build "follow up in three days".

