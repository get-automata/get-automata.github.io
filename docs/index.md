---
layout: home

hero:
  name: Automata
  text: Build a workflow by drawing it
  tagline: >-
    A graph of nodes that read email, call a model, query a database, post to
    Slack. Something starts it; the engine works out what runs, in what order,
    with what data — and records what happened.
  image:
    src: /logo.svg
    alt: Automata
  actions:
    - theme: brand
      text: Get started
      link: /guide/running-it
    - theme: alt
      text: What Automata is
      link: /guide/
    - theme: alt
      text: Browse the nodes
      link: /integrations/

features:
  - title: It tells you what fits
    details: >-
      Every port carries a schema, and schemas propagate through the graph. So
      the editor completes trigger.from.address after you type "trigger.",
      refuses an edge whose ends could never fit, and says when a field you
      named is not on the thing you are reading from.
    link: /guide/expressions
    linkText: Expressions

  - title: A line means something exact
    details: >-
      A plain edge orders two nodes. An accent edge orders and feeds. A dashed
      one is a dependency created by an expression — drawn so a graph wired
      that way does not look disconnected while being anything but.
    link: /guide/nodes-and-ports
    linkText: Nodes, ports and edges

  - title: A draft can be half-built
    details: >-
      Only publishing demands a graph that can actually run. "Unfinished" and
      "wrong" are different things, and a node you dragged out thirty seconds
      ago is the first, not the second.
    link: /guide/validation
    linkText: Validation

  - title: Failures are recorded, not swallowed
    details: >-
      Every run and every node run is a row. A process that dies mid-run leaves
      work another process resumes rather than restarts, and a trigger only one
      instance should hold is held by exactly one, through a lease.
    link: /guide/executions
    linkText: Executions
---

<SiteStats />

Mail (IMAP, SMTP) · Slack · GitHub · Notion · Postgres · AMQP · HTTP and
webhooks · OpenAI · Mastra · timers and cron · and the logic that joins them
together — branching, filtering, merging, fan-out, loops, reshaping.

Adding your own is [a scaffolded command and a few small files](/extend/).
