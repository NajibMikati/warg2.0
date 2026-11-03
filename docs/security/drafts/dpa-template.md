# DRAFT: data processing agreement template

**Draft for your approval. Needs legal review. This is an outline of the facts a DPA needs, and it is not a finished agreement.
A lawyer should choose the form, and should add the Standard Contractual Clauses or other transfer terms if needed. Not published.**

---

This agreement is between [Warg's legal name] ("Warg") and [Customer] ("Customer"), and forms part of [the main agreement].

## 1. Roles

Customer is the controller of Customer Personal Data. Warg processes it as a processor, on Customer's instructions. [Legal
to confirm definitions, and that this is the right structure.]

## 2. Instructions

Warg processes Customer Personal Data to provide the service as described in [the main agreement and documentation], and as
Customer otherwise instructs in writing.

## 3. Details of processing

| | |
| --- | --- |
| **Subject matter** | Deciding, routing and recording actions proposed by Customer's AI agents |
| **Duration** | The term of the main agreement [and any period after it: for legal review] |
| **Categories of data subject** | Customer's staff who use Warg; people about whom Customer's agents send data, such as Customer's own customers |
| **Categories of personal data** | Staff: name, work email, title, team, groups, approval limits, delegations, decisions made. Others: customer identifiers, and whatever Customer's agents send in an action's `metadata` |
| **Special categories** | None expected. Warg does not inspect `metadata` and cannot prevent it. [Legal: Customer should agree not to send them, or state otherwise.] |

## 4. Confidentiality

[Warg's staff with access are bound to confidentiality: confirm this is true of your arrangements.]

## 5. Security

Warg maintains the measures in Annex 1.

## 6. Subprocessors

Customer authorizes the subprocessors at [link to list]. Warg will give [notice period] notice of a new one, and Customer may
object [on what grounds, and with what result: for legal review]. Warg will bind each by written terms no less protective.

## 7. Assisting Customer

Warg will help Customer respond to data subjects' requests and meet its obligations, [at whose cost: for legal review].

The record is append-only. **Warg cannot today change or remove personal data once it is in the record, and has no function to
delete a workspace.** [This must be resolved before signing with anyone subject to GDPR: see `../evidence-export.md`, decision
5. Customer should send references rather than personal data in `metadata` in the meantime. Do not promise deletion below
unless it has been built.]

## 8. Personal data breach

Warg will notify Customer without undue delay after becoming aware of a breach. [A number of hours, and a contact, only if you
can meet it.]

## 9. Return or deletion

At the end of the agreement, [Warg will delete or return Customer Personal Data: not built, see section 7. State what will
really happen, and how backups are treated.]

## 10. Audit

Warg will make available the information needed to show compliance. [Terms for audits: for legal review. Warg has no SOC 2
report to offer in place of one.]

## 11. Transfers

[Transfer mechanism: for legal review.]

## Annex 1: Security measures

What the code does on 2026-11-03. Revisit before signing.

- **Isolation:** each request runs in a restricted database role, with row level security limiting it to one workspace, and for
  activity to one mode. Tested with production's database roles, on every table holding workspace data.
- **Integrity:** decisions, policy versions and the record refuse changes and deletions. Each record event is hash-chained with SHA-256.
- **Credentials:** API keys and session tokens are stored only as SHA-256 hashes, and keys can be scoped, rotated and revoked.
  Sessions last at most 12 hours.
- **Separation of duties:** the API's database login cannot read credentials or contact requests, or change what is on the record. An
  agent's key cannot approve an action.
- **In transit:** HTTPS, with HSTS. [Database connection: require TLS in the connection string; confirm.]
- **At rest:** [from the database provider: confirm from Neon's documents.]
- **Testing:** automated tests on every pull request and every push to main.
- **[Backups, logging, staff access, incident response, independent copy of the record:** say only what is true when this is signed.]
