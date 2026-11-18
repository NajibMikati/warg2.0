# Pagination

Cursor-based lists.

List endpoints return a page and a cursor. Pass `next_cursor` back as `cursor` until `has_more` is false.

A page

```
{
  "object": "list",
  "data": [ ... ],
  "has_more": true,
  "next_cursor": "cur_YWN0XzAxazd4"
}
```

Treat a cursor as opaque. Because a cursor marks a position rather than a page number, new actions arriving while you read cannot make you see one twice or miss one.

## Order

Actions and decisions come newest first. Agents come by id. Record events come oldest first, because the chain is verified from its start.

## Page size

`limit` from 1 to 100, default 20.

## In the SDK

Every page

```
for await (const action of warg.actions.iterate({ status: "waiting" })) {
  console.log(action.summary);
}
```

## Reading everything

Without the SDK

```
let cursor;
do {
  const url = new URL("https://api.trywarg.com/v1/actions");
  url.searchParams.set("limit", "100");
  if (cursor) url.searchParams.set("cursor", cursor);

  const page = await (await fetch(url, { headers })).json();
  for (const action of page.data) handle(action);
  cursor = page.has_more ? page.next_cursor : undefined;
} while (cursor);
```

## Common mistakes

- **Stopping on an empty page.** Stop when `has_more` is false.
- **Building a cursor yourself.** Its contents can change. Store it and send it back as it came.
- **Reading the record newest first.** It only comes oldest first, because a chain is [verified from its start](https://trywarg.com/docs/api/record#verify-it-yourself).
