# Triggers

A trigger is **two halves**, and keeping them apart is what makes the rest work.

**In the graph** it is a node with no inputs — the place data enters. It has an
output port whose schema is what `trigger.*` completes against.

**Outside the graph** it is whatever makes a run exist at all: a timer, a queue
consumer, an inbound HTTP route, a mailbox poll. That half has a lifecycle of
its own — `activate()` when the version is published, `deactivate()` when it
stops being published.

Every trigger is a node without inputs, but **not every node without inputs is
a trigger**: a constant or a clock also starts a graph without being something
the outside world can activate. The flag is explicit
(`trigger: true`), and `GET /integrations/nodes` reports it, because it cannot
be derived.

## Live exactly while published

Triggers come up when a version is published and go down when it is archived —
and on boot, for versions that are already published. Nothing else turns them
on.

`GET /workflows/:id/triggers` answers "why isn't this firing?" for the
published version:

| state | |
| --- | --- |
| `RUNNING` | activated here, holding whatever it needs to fire |
| `STOPPED` | should be running and isn't, with no recorded reason — usually another instance owns it |
| `FAILED` | tried and could not; `lastError` says why |
| `ON_DEMAND` | nothing to activate. A webhook is resolved per request; a manual run is started by the API. Both are working correctly while holding nothing. |
| `DISABLED` | the workflow is switched off |

::: warning It reports what *this instance* knows
Trigger state is held in memory, so it resets on restart and describes no other
process.
:::

`DISABLED` is reported for **every** trigger, including the on-demand ones,
because the answer to "why isn't this firing?" is the same for all of them.

## The nine triggers

| | |
| --- | --- |
| [`time.cron`](/integrations/time#time-cron) · [`time.interval`](/integrations/time#time-interval) | a schedule |
| [`http.webhook`](/integrations/http#http-webhook) | an inbound request |
| [`imap.onNewEmail`](/integrations/imap#imap-onnewemail) | a mailbox |
| [`slack.onMessage`](/integrations/slack#slack-onmessage) | a Slack message |
| [`github.onEvent`](/integrations/github#github-onevent) | a repository event, over a signed webhook |
| [`amqp.onQueue`](/integrations/amqp#amqp-onqueue) | a broker queue |
| [`postgres.listen`](/integrations/postgres#postgres-listen) | `NOTIFY` on a channel |
| [`debug.manualTrigger`](/integrations/debug#debug-manualtrigger) | nothing — you start it yourself |

## More than one instance

A trigger declares **ownership**:

| | |
| --- | --- |
| `exclusive` (default) | one instance may hold it, claimed by a lease. A timer or a poll that would otherwise fire once per instance. |
| `shared` | every instance activates it. A broker subscription where competing consumers share the load, so more instances is more throughput rather than duplicate work. |

The default is `exclusive` on purpose: a trigger that forgets to say gets
singleton behaviour, which is wrong-but-safe rather than silently duplicating.

Leases live in a table. A process claims one with a `runnerId`, heartbeats
while it holds it, and a stale lease — no heartbeat for 60 seconds — can be
stolen by another process, which is how failover happens without a coordinator.
`AUTOMATA_TRIGGER_LEASE=off` restores the pre-lease behaviour, where every
instance activates everything.

## Webhooks

`ALL /webhooks/:workflowId/:nodeId` is owned by the HTTP integration, not by
the core, and accepts any method the node's config allows. GitHub has its own
signed route at `POST /webhooks/github/:workflowId/:nodeId`.

A webhook holds nothing, so there is nothing to activate and nothing to lease —
it is `ON_DEMAND`. When the workflow is disabled the route simply stops
accepting, with a 400.

::: warning The URL is the only secret
There is no authentication in front of a webhook: the workflow and node UUIDs
are what makes it hard to guess. Do not treat one as an authenticated endpoint.
:::

[Writing a trigger →](/extend/trigger)
