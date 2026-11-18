# Core concepts

Actions, decisions, limits, approval authority, policies and the record, and how they fit together.

Six ideas carry everything in Warg. Each one maps to a screen in the app and an object in the API.

## Actions

An action is one thing an agent proposes to do: a refund, a discount, a promise, an access grant. It has a type, an amount or other measure, the agent that proposed it, and usually a customer. Every action gets an id like `act_40H9C` and is kept forever.

## Decisions

A decision is the answer to an action: approve, send to a person, approve a safer version, or block. It records who or what decided (a policy step, or a person), why, and the policy version in force.

## Limits

A limit is the most an agent may do on its own for one type of action, in that type's measure. Under it, an approved action runs. Over it, a person decides.

## Approval authority

Authority is the most a person may approve, per type of action. An action over its agent's limit goes to the first person whose authority covers it.

## Policies

A policy is an ordered list of steps for one or more action types. The first step that matches decides. Policies are versioned; every decision records the version that made it.

## The record

Everything above lands on one record, along with what the payment system really did, what the agent told the customer, and every read of personal data. The record is what reports, evidence packs and auditor links are built from.

| Concept | In the app | In the API |
| --- | --- | --- |
| Action | Approvals, Decisions | `/v1/actions` |
| Decision | Decisions | `/v1/decisions` |
| Limit | Agent, Limits tab | `/v1/agents/{id}/limits` |
| Authority | Settings, Approval authority | Not yet exposed |
| Policy | Policies | `/v1/policies` |
| Record | Audits, Reports | `/v1/reports` |

## How they are stored

Each concept is a real object with a real boundary. An action and its decision commit in one transaction with their events. Decisions and policy versions can never be changed, by anyone going through the application, because the database refuses it. See [the data model](https://trywarg.com/docs/architecture/data-model) and [action states](https://trywarg.com/docs/architecture/action-lifecycle).
