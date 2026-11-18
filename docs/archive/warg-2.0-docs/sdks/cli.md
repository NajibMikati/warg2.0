# CLI

Test policies and send test actions from your terminal.

Install

```
npm install -g @trywarg/cli
warg login
```

## Send a test action

Terminal

```
warg check --agent agt_support --action refund --amount 860.00
```

## Run a policy test

Terminal

```
warg policies test pol_refunds --amount 760 --customer-tenure 4
```

## What to do until then

Send a test action with `curl` and a `wk_test_` key. See [your first call](https://trywarg.com/docs/api). Test keys use your real agents, limits and policies, and keep their own actions and record.
