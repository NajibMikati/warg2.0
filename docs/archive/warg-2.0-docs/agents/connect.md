# Connect an agent

Connect an agent from any vendor, or one you built, and choose what Warg decides for it.

Open **Agents** and choose **Connect agent**. The wizard has five steps; nothing changes for the agent until you finish, and new agents start in Watch only.

## 1. Choose where it runs

Pick the vendor: Decagon, Sierra, Intercom, Ada, Zendesk, Salesforce, Kustomer, Gorgias, Freshdesk, or **Custom API** for an agent you built.

## 2. Authorize Warg

Sign in to the vendor and approve Warg's access. Warg asks only to read the actions the agent proposes and to answer them. For a custom agent, Warg creates an API key instead.

## 3. Choose actions

Tick the action types Warg decides for this agent. Anything you leave unticked runs as it does today and is not recorded.

## 4. Set limits

Enter a limit per action type. Under it the agent acts alone; over it a person decides. Enter 0 to send every one to a person. Start low: Warg suggests raising limits from the record.

## 5. Review and connect

Check the summary and connect. The agent appears in **Agents** with Watch only on, so you can read the [shadow report](https://trywarg.com/docs/shadow-mode) before turning it on.

## On a real workspace

> The wizard above runs in the demo. For a real workspace, the Warg team adds your agent with you and you create its key, because vendor sign-in is not connected yet. A custom agent can start today with the [TypeScript SDK](https://trywarg.com/docs/sdks).

## A safe order to roll out

1. **Start in Watch only** Everything runs and Warg records what it would have decided. Read the [shadow report](https://trywarg.com/docs/shadow-mode).
2. **Set limits low** Actions over a limit go to a person, so low limits show you more cases to learn from.
3. **Turn off Watch only for one agent** Start with the one whose actions are easiest to reverse.
4. **Raise limits on evidence** Use what people approved unchanged, not how confident the vendor sounds.

## If an action has no limit and no policy

Warg sends it to a person. Nobody has said it may go ahead, so it does not.
