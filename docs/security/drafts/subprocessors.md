# DRAFT: subprocessors

**Draft for your approval. Needs legal review. Not published.**

Warg uses the following companies to provide the service. [Warg's legal name] will give notice of a new subprocessor
[how, and how long in advance: for legal review].

| Subprocessor | What it does for Warg | Data it handles | Where | Status today |
| --- | --- | --- | --- | --- |
| Neon | Hosts the Postgres database | Everything Warg stores: see the privacy policy | United States ([region: confirm when the project is created]) | Chosen. Not yet run in production. |
| Vercel | Hosts the website and API | Requests and responses passing through, and server logs | [confirm with Vercel] | In use for the website. |
| WorkOS | Will handle sign-in | Names, work email addresses, and sign-in details | [confirm with WorkOS] | **Not connected.** Do not list as live until it is. |
| Sentry | Will collect error reports | Error details, which may include what a request contained, depending on how scrubbing is set up | [confirm with Sentry] | **Not connected.** Do not list as live until it is. |

**Left out on purpose:**

- Each provider's security certifications and encryption claims. Quote them from their own current documents.
- AWS, for the record's export: add it if and when that is built.
- Inngest: the README suggests it as one way to schedule the sweep. It would see only the sweep's secret. Add it if you use it.
- Whether a DPA is signed with each provider. That is yours to check, and should be done before this is published.
