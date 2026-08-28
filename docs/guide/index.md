# What Automata is

A workflow-automation tool. You draw a graph: nodes that read a mailbox, call a
model, query a database, post to Slack, and edges that say what runs after
what. Something starts it — a schedule, a webhook, a new message — and the
engine works out the order, moves the data, and records what happened.

```
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│  On new mail │─────▶│  Is it from  │─TRUE▶│  Draft a     │
│   (trigger)  │      │  a customer? │      │  reply (LLM) │
└──────────────┘      └──────────────┘      └──────┬───────┘
                                                   │
                                            ┌──────▼───────┐
                                            │  Send mail   │
                                            └──────────────┘
```

<SiteStats />

## Two projects

Automata is two programs, in **two separate git repositories**, checked out
side by side:

| | | |
| --- | --- | --- |
| `automata-server` | the engine and its HTTP API | `:1337` |
| `automata-web` | the editor | `:3000` |

There is no monorepo and no root build. Each installs and runs on its own. The
server needs nothing running — SQLite in a file, everything in one process; the
editor needs the server.

[Running it →](/guide/running-it)

## What is different about it

Most of the interesting decisions here are about **being honest with the person
building the workflow** rather than about the engine being clever.

**Schemas propagate.** A port does not just have a name, it has a shape, and
the shape survives the graph: a `logic.if` forwards what it was handed rather
than shrugging, a `logic.transform` derives its output from its own config. So
the editor can complete an expression three hops from where the data entered,
and refuse an edge whose ends could never fit. When it cannot know, it says
nothing rather than guessing — a wrong answer costs more than a missing one.

**Ports mean waiting.** If a node has to wait for a value, or collect several,
that is a port. If it merely needs to *know* one, that is config — and config
can hold an expression, so it still varies per run. Most nodes therefore have a
single `INPUT` port that carries order rather than data.

[Ports or config →](/guide/ports-or-config)

**Expressions are path lookups, never code.** <code v-pre>{{ trigger.subject }}</code> reads a
value and nothing more: no operators, no `eval`. A workflow definition is user
data running in-process with credentials in scope, and that is the whole
reason.

**A draft may be half-built.** The server validates every version it stores,
but it only demands a graph that can *run* when one is published. Structurally
sound and finished are different questions, and the second one is not fair to
ask of something being drawn.

## What it is not, yet

Working software, used by its author, and not hardened for anyone else:

- **No authentication.** Every endpoint is open, and connection credentials are
  stored unencrypted. Fine on localhost; a blocker anywhere else.
- **One instance.** Leases make a second instance *safe* for triggers, but the
  Temporal runtime — the path to more than that — is not production-ready.
- **Nodes run sequentially**, including the items of a fan-out.

None of this is hidden in the code. Each is written down, with the reasoning,
in the repositories' `CLAUDE.md`.
