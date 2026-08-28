# Slack

Posts to Slack, and starts workflows from messages the app can see.

## Connection

Two tokens, for two different things:

- the **bot token** (`xoxb-`) authorises API calls — posting a message;
- the **app token** (`xapp-`) opens the Socket Mode websocket that events
  arrive on.

Only the bot token is required. Without an app token `slack.postMessage`
works and `slack.onMessage` cannot start, which is a clearer failure than a
websocket that never connects.

<ConnectionFields integration="slack" />

## Nodes

### On Message {#slack-onmessage}

<NodeDetail type="slack.onMessage" />

Over **Socket Mode**, so there is no inbound route to expose and nothing to
sign.

`shared` ownership: Slack allows several Socket Mode connections for one app
and delivers each event to exactly one of them — that is how it supports
rolling restarts. So a second instance shares the load rather than doubling it,
like `amqp.onQueue` and unlike `postgres.listen`.

`ignoreBots` defaults on. A workflow that posts to the channel it listens to
is a loop, and this is the switch that stops it.

### Post Message {#slack-postmessage}

<NodeDetail type="slack.postMessage" />

`TEXT` is a real input port — the message body normally *is* a value from
elsewhere — while the channel is config. `INPUT` beside it is the ordinary
control port, for "post this once that finished".

`threadTs` turns the message into a threaded reply.

