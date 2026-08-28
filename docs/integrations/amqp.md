# AMQP

Publish to and consume from an AMQP broker such as RabbitMQ.

## Connection

`port` and `vhost` default to the AMQP defaults (5672, `/`).

<ConnectionFields integration="amqp" />

## Nodes

### Emit to Exchange {#amqp-emittoexchange}

<NodeDetail type="amqp.emitToExchange" />

`MESSAGE` is the body — a real input port, since it is the value being
published. `INPUT` beside it is the control port, for publishing once
something else has finished.

`assertExchange` declares the exchange if it is missing, which is convenient
in development and a way to create a typo in production.

### On Queue {#amqp-onqueue}

<NodeDetail type="amqp.onQueue" />

`shared` ownership — **competing consumers**. Every instance subscribes and
the broker shares the deliveries out, so a second instance adds throughput
instead of doubling the work. This is the trigger the `shared` option exists
for.

`prefetch` bounds how many unacknowledged messages one consumer holds.
`requeueOnError` decides what happens to a message whose run failed: back on
the queue, or dropped. Requeueing a message that fails deterministically is an
infinite loop — set up a dead-letter policy on the broker if you turn it on.

::: info A disabled workflow does not consume
Its triggers are **not activated at all**, rather than activated and refusing.
A live consumer would take messages off the broker only to discard them.
:::

