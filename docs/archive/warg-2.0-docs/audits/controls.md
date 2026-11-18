# Controls

Map Warg's checks to your control framework.

## Control mapping

In **Settings**, **Controls**, give each Warg check the id of the control it evidences, such as FIN-04 for amount checks.

## Evidence by control

Exceptions and evidence packs show the control they relate to, so audit samples line up with your framework.

## The default mapping

| Control | What it proves | Area |
| --- | --- | --- |
| FIN-01 | Every payment over a limit has an approval | Money |
| FIN-02 | Every agent payment reconciles to the system of record | Money |
| FIN-04 | Payments match the approved amount | Money |
| FIN-05 | Payments reach the approved recipient | Money |
| FIN-06 | No payment runs twice | Money |
| CX-01 | Customers are given the required terms | Customers |
| CX-02 | Agents make no unconfirmed promises | Customers |
| CX-03 | Commitments to customers are kept | Customers |
| CX-04 | Customers can always reach a person | Customers |
| CX-05 | Issues are resolved the first time | Customers |
| CX-06 | Customers in the same situation are treated alike | Customers |

These ids are defaults, not a certification. Rename them to match your own framework. Each rename is written to the activity log, and auditors see the ids on every check, in evidence packs and in reports.
