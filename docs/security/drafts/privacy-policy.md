# DRAFT: privacy policy

**Draft for your approval. Needs legal review. Not published.** It has been written from what the code stores, and it has not
been checked against GDPR, CCPA or any other law. A lawyer needs to add the legal bases, rights and required wording.

---

Last updated: [date]

This policy explains what [Warg's legal name], [address] ("Warg") collects and why. Questions: [privacy contact address].

## When you contact us

If you use our contact form, we keep what you send: your name and work email, and if you give them your company, how many
agents you run, your message, and which page you came from. We use it to answer you. We keep it [how long: nothing in the code
deletes it, so choose, and build it].

## When your company uses Warg

Your company decides what goes into Warg, and for this data we act on its behalf. [Legal to confirm the controller and processor
wording, and refer to the DPA.] We store:

- **People in the workspace:** name, email, title, team, groups, approval limits and delegations.
- **Agents and policies:** their names, settings and history.
- **Actions your agents propose:** the type, amount, customer identifier, and whatever your agent sends in `metadata`, as sent.
  Your company controls what its agents send, and this can include personal data about its customers.
- **Decisions:** who or what decided, when and why, and questions and answers about an action.
- **The record:** a permanent, hash-chained log of those events.
- **API keys and sessions:** only as hashes, with each key's last four characters and when it was last used.

### How long we keep it

Decisions and the record are kept for the life of the workspace, and **cannot be changed or removed**: that is what makes the
record reliable. [Legal: this needs care. It conflicts with a request to erase personal data held in the record. See
`../evidence-export.md`, decision 5. Nothing in the code clears personal data today, or deletes a workspace.]

Keys for retried requests, with the answer each one got, can be reused after 24 hours, and nothing removes them otherwise.
[Choose a period, and build it.] Signed-in sessions stop working after 12 hours, and a row saying they existed stays.

## Cookies and browser storage

- `warg_session`: keeps you signed in. Up to 12 hours. Scripts cannot read it.
- `warg_live`: says that you are signed in, and holds nothing else. Up to 12 hours.
- Browser storage: your theme, whether you collapsed the sidebar or dismissed the announcement, and the demo's state. It stays
  in your browser and is not sent to us.

We use no advertising or analytics cookies, and no third-party scripts.

## Who else handles it

See our [subprocessor list]. We do not sell personal data. [Legal to confirm this wording.]

## Where

[The database is planned for a US region. Add international transfer wording if you serve people outside the US.]

## Your rights

[Legal to write. Say how to make a request, and be careful about what can be done within the record.]

## Changes

[How you will announce changes.]

---

**Left out on purpose:** what Vercel records about requests, such as IP addresses, in its own logs: confirm this with Vercel
and add it. Anything about WorkOS and Sentry: add it when they are connected, since both will handle personal data.
