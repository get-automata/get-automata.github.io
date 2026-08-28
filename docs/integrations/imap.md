# IMAP

Reads a mailbox, and starts workflows from incoming email. One trigger, no
other nodes — sending is [SMTP](/integrations/smtp)'s job.

## Connection

`secure` is TLS on connect (port 993). `allowInvalidCertificate` exists for
self-signed servers on a network you control, and is the wrong answer to a
certificate error anywhere else.

<ConnectionFields integration="imap" />

## Nodes

### On New Email {#imap-onnewemail}

<NodeDetail type="imap.onNewEmail" />

Connects, sweeps for anything unseen, then **IDLEs** and sweeps again on each
notification. It does not poll on a timer.

`exclusive` ownership: an inbox is not a work queue, so two instances would
both see every message. One holds it through a
[lease](/guide/triggers#more-than-one-instance).

`markSeen` is what stops a message being handled twice — with it off, a
restart re-sweeps everything unseen and starts a run for each. `includeBody`
costs a fetch per message, so leave it off if the workflow only reads headers.

**The trigger opens its own connection**, not the pooled client every other
node gets. A subscription built on the shared client could not be torn down on
`deactivate()` without breaking the nodes using it.

The output shape is what makes `trigger.from.address` complete —
optional most of the way down, which
[completion sees through](/guide/expressions#completion-and-how-deep-it-goes).

