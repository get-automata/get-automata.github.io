# Testing what you wrote

```bash
pnpm test                    # jest
pnpm test -- -t "name"       # one test
pnpm test:temporal           # the durable runtime, against a real test server
pnpm build                   # webpack; produces a self-contained dist/main.js
```

## What the conformance suite already covers

`src/integrations.conformance.spec.ts` runs over **every registered
integration**, so a new one is covered the moment it is listed. You do not
write these:

- node types are named for the integration that owns them;
- every config schema has a JSON Schema form;
- `getPorts` resolves from config it cannot parse;
- port ids are unique per side and not shared across;
- every port is named and carries a schema with a JSON Schema form;
- a trigger has no inputs.

Bumping the count assertion is the scaffolder's job.

## What is worth writing

A node is a plain object with two async methods and no framework coupling, so
its tests need no container:

```ts
describe('linear.createIssue', () => {

    it('emits the created issue', async () => {
        const result = await createIssueNode.execute(
            contextWith(new FakeLinear()),
            {},
            { team: 'ENG', title: 'Hello', description: '', priority: 0 },
        );

        expect(result.outputs.ISSUE).toMatchObject({ identifier: 'ENG-1' });
    });
});
```

Three things are worth a test each, because getting any of them wrong is
**silent**:

**Ports from empty config.** `await node.getPorts({} as never, {})` must return
something. This is the failure that takes the editor down.

**A port left out of `outputs`.** If your node can skip a branch, assert which
key is present — a typo'd port id emits nothing and skips everything downstream
without erroring.

**The schema you promise.** If an output port declares a shape, assert that
`execute` actually produces it. Nothing checks that the declaration and the
value agree, and the declaration is what everyone downstream writes their
expressions against.

::: tip Prefer a fake over a mock for the client
`createClient` returns whatever you like, so a hand-written fake implementing
the one method you call reads better than a mocking framework and survives a
refactor of the real client.
:::

## Running it for real

Nothing beats calling the thing once. The single-node endpoint takes the config
in the body, so there is no workflow to build:

```bash
curl -X POST localhost:1337/integrations/nodes/test \
  -H 'content-type: application/json' \
  -d '{
    "type": "linear.createIssue",
    "config": { "team": "ENG", "title": "From Automata" },
    "connectionId": "…",
    "trigger": { "subject": "test" },
    "input": { "INPUT": [] }
  }'
```

The response carries the outputs, the duration, and the **resolved config** —
the config after expressions and zod defaults, which is what tells you whether
your `expressible()` field did what you meant.

A node that fails answers **200** with `status: "FAILED"`; only a malformed
request is a 400.

::: danger It really runs
The issue is created. The mail is sent. The model is billed. There is no dry
mode, and nothing is written to the execution history — the response is the
only record.
:::

## What CI does, and does not

Every push and PR runs `install --frozen-lockfile`, `tsc --noEmit`, tests and a
build.

**Neither repository runs its linter as a gate.** The server's script is
`eslint --fix` against a repo that is not prettier-clean, and the editor's has
twelve known `react-hooks/set-state-in-effect` findings — one per fetch hook.
`pnpm test:e2e` is still the unmodified Nest starter test and fails by
construction. Each workflow says so at the bottom rather than leaving it to be
rediscovered. All three are worth fixing; none is a gate until it can pass.

## The seams, if you touch execution

Execution is split so a durable runtime can replace the effectful halves
without touching the semantics:

| | |
| --- | --- |
| `WorkflowRuntime` | where a **run** happens |
| `NodeExecutor` | where a **single node** runs |

Both are bound by token, and swapping the two providers is the whole Temporal
integration.

`WorkflowScheduler` is **pure** — no I/O, no clock, no randomness — which is
what makes a run replayable. Its tests use zero stubs. If one ever needs a
mock, something effectful has leaked in, and that is the finding.
