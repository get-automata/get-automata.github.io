# Postgres

Query a Postgres database, and react to its notifications.

## Connection

The same connection serves both nodes, but the trigger opens a session of its
own: a `LISTEN` has to hold one open, and the pooled client is shared with
every node using the connection.

<ConnectionFields integration="postgres" />

## Nodes

### Query {#postgres-query}

<NodeDetail type="postgres.query" />

`PARAMS` is a port, and parameters are how a value from the run reaches the
SQL. **Build the query with placeholders and pass the values** — string
interpolation into `query` is SQL injection with extra steps, and an
expression makes it easy to do by accident.

`schema` describes a row. Declaring it is what lets completion offer column
names downstream instead of stopping at `ROWS`.

### On Notification {#postgres-listen}

<NodeDetail type="postgres.listen" />

`exclusive` ownership, and the reason is the opposite of `amqp.onQueue`'s:
`NOTIFY` is a **broadcast**, so every session listening on the channel
receives it. Two instances would both fire.

`parseJson` treats the payload as JSON. `reconnectDelayMs` is the wait
before retrying a dropped session — the connection *will* drop, and a listener
that does not come back is a workflow that silently stops.

