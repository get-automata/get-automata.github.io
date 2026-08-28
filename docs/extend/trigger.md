# A new trigger

A trigger is a node plus a second half that lives **outside any execution**.

```ts
export const intervalTrigger: TriggerDefinition<IntervalConfig> = {
    trigger: true,                       // the flag, and it cannot be derived

    type: 'time.interval',
    name: 'Interval',
    description: 'Starts the workflow every N seconds',

    configSchema: intervalConfigSchema,
    triggerHost: IntervalTriggerHost,    // a class, not an instance
    ownership: 'exclusive',

    async getPorts() {
        return {
            inputs: [],                  // a trigger has none, by definition
            outputs: [{
                id: 'OUTPUT',
                name: 'Tick',
                schema: z.object({ firedAt: z.string() })
                    .describe('When this tick fired.'),
            }],
        };
    },

    async execute(context) {
        return { outputs: { OUTPUT: context.executionInput } };
    },
};
```

## The two halves

**In the graph** it is a node with no inputs. Its `execute` runs at the top of
every run and normally does one thing: hand the payload on, so the rest of the
graph can read it. Its output schema is what `trigger.*` completes against —
declare it properly, or every expression downstream starts blind.

**Outside the graph** it is whatever makes a run exist: a timer, a consumer, a
route. That half comes up when the version is published and goes down when it
is archived.

::: info Not every node without inputs is a trigger
A constant or a clock also starts a graph without being something the outside
world can activate. `trigger: true` is explicit for that reason, and
`GET /integrations/nodes` reports it so the editor can offer a list of them.
:::

## The host

Long-lived resources go in a `TriggerHost`, which the DI container builds:

```ts
@Injectable()
export class IntervalTriggerHost implements TriggerHost<IntervalConfig> {

    private readonly timers = new Map<string, NodeJS.Timeout>();

    async activate(binding: TriggerBinding<IntervalConfig>) {
        const fire = () => {
            void binding
                .start({ firedAt: new Date().toISOString() })
                .catch(error =>
                    binding.logger.error(
                        `Interval trigger "${binding.nodeId}" could not start a run`,
                        error,
                    ),
                );
        };

        const handle = setInterval(fire, binding.config.seconds * 1000);

        /* the HTTP server keeps the process alive; a schedule shouldn't */
        handle.unref?.();

        this.timers.set(binding.key, handle);

        if (binding.config.runOnActivate) {
            fire();
        }
    }

    async deactivate(binding: TriggerBinding<IntervalConfig>) {
        const handle = this.timers.get(binding.key);

        if (handle) {
            clearInterval(handle);
            this.timers.delete(binding.key);
        }
    }
}
```

Register it in the module that carries the integration:

```ts
@Integration(TIME_INTEGRATION)
@Module({ providers: [IntervalTriggerHost] })
export class TimeNodesModule { }
```

**A host, rather than the definition's own `activate()`, because a definition
is a singleton with nowhere to put state.** The handles used to live in a
module-scoped `Map`; as instance state they are testable on their own.

It is declared per **trigger**, not per integration, because triggers of one
integration differ: a webhook holds nothing while a queue consumer holds a
connection. A trigger that holds nothing declares no host at all — `http.webhook`
and `debug.manualTrigger` are both `ON_DEMAND`.

### The binding

| | |
| --- | --- |
| `key` | `${workflowVersionId}:${nodeId}` — key your own state by this |
| `config` | already parsed against the node's `configSchema` |
| `start(payload)` | starts a run; the payload becomes the execution input |
| `signal` | aborted immediately **before** `deactivate()` |
| `connection` | set when the definition declares `requiresConnection` |
| `logger`, `workflowId`, `workflowVersionId`, `nodeId` | |

`signal` exists so a host with work in flight — a reconnect backoff, a poll, a
retry — checks it instead of keeping its own "should I still be running?" flag,
which is a second source of truth that can disagree with the first.

::: warning `connection.client` is deliberately not populated
The executor's client is pooled per process and shared with every node using
that connection, so a subscription built on it could not be torn down on
`deactivate()` without breaking them.

A trigger that needs a live connection **opens its own from `config`**, and its
lifetime is the activation's. That is what `imap.onNewEmail` and
`postgres.listen` do.
:::

## Ownership

```ts
ownership: 'exclusive' | 'shared'
```

| | | |
| --- | --- | --- |
| `exclusive` | one instance, claimed by lease | a timer, a mailbox, a `LISTEN` |
| `shared` | every instance | competing consumers, where a second instance adds throughput |

**The default is `exclusive`**, on purpose: a trigger that forgets to say gets
singleton behaviour, which is wrong-but-safe rather than silently duplicating.

Getting this right is a judgement about the *protocol*, not about Automata.
Three registered triggers make the distinction concrete:

- `amqp.onQueue` is `shared` — the broker shares deliveries between consumers;
- `slack.onMessage` is `shared` — Slack allows several Socket Mode connections
  for one app and delivers each event to exactly one, which is how it supports
  rolling restarts;
- `postgres.listen` is `exclusive` — `NOTIFY` is a **broadcast**, so every
  listening session gets it and two instances would both fire.

Only triggers that activate at all are leased. A webhook holds nothing, so
there is nothing to claim.

## Lifecycle, in order

1. A version is **published** (or the server boots on an already-published one).
2. If the workflow is **disabled**, nothing is activated — not activated and
   refusing. A live consumer would take messages off the broker only to discard
   them.
3. For an `exclusive` trigger, a **lease** is claimed. Losing the race means
   this instance does not activate; the trigger reports `STOPPED`.
4. `activate(binding)` runs.
5. On each event, `binding.start(payload)`. It re-reads the enabled flag —
   deactivation normally stops a trigger, but a delivery already in flight can
   arrive after it.
6. The version stops being published, or the process shuts down: `signal` is
   aborted, then `deactivate(binding)` runs.

## Reporting

`GET /workflows/:id/triggers` describes each trigger of the published version:
`RUNNING`, `STOPPED`, `FAILED`, `ON_DEMAND` or `DISABLED`. It reports what
**this instance** knows — state is in memory, resets on restart, and describes
no other process.

If your trigger can fail to come up, fail loudly in `activate()`: the error
lands in `lastError`, which is the answer to "why isn't this firing?".

## Testing one

A trigger's host is an ordinary injectable class with no framework coupling in
its methods — construct it and call `activate` with a fake binding:

```ts
const host = new IntervalTriggerHost();
const started: unknown[] = [];

await host.activate({
    key: 'v1:n1',
    nodeId: 'n1',
    config: { seconds: 1, runOnActivate: true },
    start: async payload => { started.push(payload); },
    logger: silentLogger,
    signal: new AbortController().signal,
} as TriggerBinding<IntervalConfig>);

expect(started).toHaveLength(1);
await host.deactivate(binding);
expect(host.size).toBe(0);
```

That the size drops back to zero is worth asserting: a host that leaks a timer
leaks it per publish, and nothing else will notice.
