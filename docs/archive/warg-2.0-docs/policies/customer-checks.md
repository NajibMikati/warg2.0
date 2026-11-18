# Customer checks

Policies about what agents say to customers.

Customer checks run on the messages agents send, not on actions. They live in **Policies** under **Customer checks**.

## Required wording

Require a phrase in a kind of message, such as return terms in every refund message.

## Forbidden statements

Stop statements an agent must never make, such as promising a delivery date the order system has not confirmed.

## Flag or stop

A check either flags the message for review after it is sent, or stops it before it is sent. Flags appear in Audits under Customer service.

## Choosing flag or stop

| Choose | When | Cost |
| --- | --- | --- |
| Flag | The rule needs a person's reading, or a false alarm would interrupt a customer | A bad message reaches the customer, and someone reviews it afterwards |
| Stop | The statement must never reach a customer | A false alarm holds a good message until a person looks |

Start new checks as flags. Once a month of flags shows the check is right, change it to stop.

## What is checked after the fact

| Check | Control | It proves |
| --- | --- | --- |
| Required terms | CX-01 | Customers are given the required terms |
| Forbidden statements | CX-02 | Agents make no unconfirmed promises |
| Commitments | CX-03 | Commitments to customers are kept |
| Escalation | CX-04 | Customers can always reach a person |
| Repeat contact | CX-05 | Issues are resolved the first time |
| Consistent treatment | CX-06 | Customers in the same situation are treated alike |

Control ids are defaults, and a controller can rename them in [Controls](https://trywarg.com/docs/audits/controls).
