# Notion

Creates and updates Notion pages, and reads database rows. Four nodes, all of
them over Notion's REST API.

## Connection

Only the integration **token** is required. `version` pins the API version
and `baseUrl` exists for testing against something else; both default, and
leaving them empty is the normal case.

<ConnectionFields integration="notion" />

## Nodes

### Create Page {#notion-createpage}

<NodeDetail type="notion.createPage" />

::: tip A page must be shared with the integration
Notion's API only sees what the integration has been given access to. A 404
from any of these nodes usually means the page or database exists and has not
been shared — the client says so in the error rather than passing the bare 404
along.
:::

### Update Page {#notion-updatepage}

<NodeDetail type="notion.updatePage" />

`archived: true` is how Notion expresses "move to trash". There is no
permanent delete here, which is the right side of that line to be on.

### Query Database {#notion-querydatabase}

<NodeDetail type="notion.queryDatabase" />

`fetchAll` pages through the whole database rather than one page of results;
`HAS_MORE` tells you whether a single-page read left anything behind. Reach
for `fetchAll` knowingly — it is one request per page, and a large database
is a lot of them.

### Create Database Item {#notion-createdatabaseitem}

<NodeDetail type="notion.createDatabaseItem" />

`titleProperty` names the column that holds the title, because Notion does
not fix what it is called.

