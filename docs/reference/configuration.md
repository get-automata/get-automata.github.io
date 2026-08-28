# Configuration

**Everything defaults**, and the whole environment is validated at boot — a bad
value fails immediately naming the variable, rather than surfacing later as a
`NaN` port or a silent fallback.

The server boots with no `.env` at all, on SQLite. Copy `.env.example` when you
want to change something.

## Server

| | Default | |
| --- | --- | --- |
| `PORT` | `1337` | 1–65535 |

## Database

| | Default | |
| --- | --- | --- |
| `DATABASE_TYPE` | `better-sqlite3` | or `postgres` |
| `DATABASE_FILE` | `automata.db` | SQLite only, relative to the working directory |
| `DATABASE_HOST` | `localhost` | Postgres only |
| `DATABASE_PORT` | `5433` | Postgres only |
| `DATABASE_NAME` | `automata` | |
| `DATABASE_USER` | `automata` | |
| `DATABASE_PASSWORD` | `automata` | |
| `DATABASE_LOGGING` | `true` | every statement |
| `DATABASE_SYNCHRONIZE` | `true` | the schema follows the entities |

SQLite is the default because it needs nothing running, so a fresh clone boots.
The Postgres defaults match the repository's `docker-compose`, so pointing at
it needs `DATABASE_TYPE` alone.

::: danger `DATABASE_SYNCHRONIZE=true` and no migrations
There are none, so the schema follows the entities. That is the right trade
while the entities are still moving and the wrong one the moment anybody else's
data is in the file. The variable exists so a real deployment can turn it off
before that is true anywhere else.
:::

## Runtime

| | Default | |
| --- | --- | --- |
| `AUTOMATA_RUNTIME` | `local` | or `temporal` |

`local` runs in this process and survives restarts: interrupted runs are
claimed and resumed rather than restarted. `temporal` swaps the two execution
seams and starts a worker — **not production-ready yet**.

Its own settings: `AUTOMATA_TEMPORAL_ADDRESS`, `AUTOMATA_TEMPORAL_NAMESPACE`,
`AUTOMATA_TEMPORAL_TASK_QUEUE`, `AUTOMATA_TEMPORAL_WORKFLOWS_PATH`.

## Triggers

| | Default | |
| --- | --- | --- |
| `AUTOMATA_TRIGGER_LEASE` | `on` | `off` restores single-instance behaviour |

An [exclusive trigger](/guide/triggers#more-than-one-instance) — an interval, a
mailbox — is held by one process through a lease, so a second instance does not
double-fire. `off` skips claiming entirely and every instance activates
everything, which is the behaviour before leases existed.

A lease is heartbeated every 15 seconds and considered stale after 60, at which
point another process may steal it. That is how failover happens without a
coordinator.

## The editor

| | |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | where the API is — `http://localhost:1337` |

::: warning Baked in at build time
`NEXT_PUBLIC_*` is inlined into the client bundle by `next build`, so a
container image is specific to the API it was built against. Pointing it
elsewhere means **rebuilding**, not restarting with a different variable.

The `Dockerfile` takes it as a build arg for that reason.
:::
