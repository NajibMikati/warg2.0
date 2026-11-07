/**
 * The Warg SDK: ask before your agent acts. No dependencies.
 *
 * A check is safe to retry. Each call gets one idempotency key that stays the same across its retries, so a timeout
 * can never turn one refund into two actions on the record.
 */

export type ActionType = "refund" | "store_credit" | "goodwill_payment" | "discount" | "purchase_order" | "access_grant" | "email_send" | "customer_promise";
export type Outcome = "approve" | "send_to_person" | "safer" | "block";

export type CheckParams = {
  agent: string;
  action: ActionType;
  /** In cents, for money actions. */
  amount?: number;
  currency?: "usd";
  customer?: string;
  /** Up to 20 keys, kept on the record. Policies can read them as facts, such as `rate` for a discount. */
  metadata?: Record<string, unknown>;
};

export type CheckResult = {
  /** The action's id. Null only when Warg could not be reached and `onUnreachable` is "allow". */
  id: string | null;
  object: "check";
  outcome: Outcome;
  /** A sentence you can show the customer. */
  reason: string;
  /** With `send_to_person`: who is deciding. */
  to?: string;
  to_id?: string;
  /** With `safer`: the version to carry out instead. */
  instead?: { description: string };
  /** The decision's id, or null while a person has not decided. */
  decision: string | null;
  /** With `send_to_person`: when it times out if nobody decides. */
  timeout_at?: string;
  /** This event's hash on the record. */
  hash: string | null;
  watch_only?: boolean;
  would_have?: { outcome: Outcome; reason: string; to?: string };
  livemode?: boolean;
  /** True when Warg could not be reached and this answer was made here. Nothing is on the record. */
  unrecorded?: boolean;
};

export type Action = { id: string; object: "action"; type: ActionType; agent: string; amount: number | null; currency: string | null; customer: string | null; summary: string; status: "waiting" | "approved" | "rejected" | "blocked" | "reversed"; reason: string; assigned_to: string | null; assigned_for: string | null; decision: string | null; timeout_at: string | null; metadata: Record<string, unknown>; created_at: string; livemode: boolean };
export type Decision = { id: string; object: "decision"; action: string; outcome: "approve" | "reject" | "change" | "safer" | "block"; decided_by: { kind: "policy" | "user" | "timeout"; id: string | null; on_behalf_of?: string }; final_at: string; reason: string; why: string[]; instead?: { description?: string; amount?: number }; policy: string | null; policy_version: number | null; policy_step: number | null; watch_only: boolean; would_have?: unknown; decided_at: string; hash: string; livemode: boolean };
export type Question = { id: string; object: "question"; action: string; agent: string; question: string; asked_by: string; asked_at: string; answer: string | null; answered_at: string | null; livemode: boolean };
/** How a wait ended. `waiting` means your own time ran out first: the action is still undecided, so do not act on it. */
export type WaitResult = { status: "waiting" } | { status: "approved" | "rejected" | "blocked" | "reversed"; decision: Decision };
export type Agent = { id: string; object: "agent"; name: string; vendor: string; model: string | null; owner: string | null; status: "active" | "paused"; watch_only: boolean; limits: Record<string, number> };
/** One agent with what it has done. `first_action` is null until its first check arrives. */
export type AgentDetail = Agent & { connected_at: string; activity: { first_action_at: string | null; last_action_at: string | null; actions_30d: number; first_action: Action | null } };
export type AgentVendor = "decagon" | "sierra" | "intercom" | "ada" | "zendesk" | "salesforce" | "kustomer" | "gorgias" | "freshdesk" | "in_house";
export type RecordVerification = { object: "record_verification"; valid: boolean; events: number; head_hash: string; first_invalid_seq?: number; problem?: string; checked_at: string; livemode: boolean };
export type RecordEventItem = { object: "record_event"; workspace_id: string; mode: "live" | "test"; seq: number; id: string; type: string; subject: string; occurred_at: string; payload: unknown; prev_hash: string; hash: string };
export type Page<T> = { object: "list"; data: T[]; has_more: boolean; next_cursor: string | null };
export type PageParams = { limit?: number; cursor?: string };

/** The API answered with an error. */
export class WargError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly param?: string,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = "WargError";
  }
}

/** Warg could not be reached after every retry, and the agent is set to hold. Do not take the action. */
export class WargUnreachableError extends Error {
  constructor(override readonly cause: unknown) {
    super("Warg could not be reached, so the action is held.");
    this.name = "WargUnreachableError";
  }
}

export type WargOptions = {
  /** Defaults to the WARG_API_KEY environment variable. */
  apiKey?: string;
  baseUrl?: string;
  /** How long one attempt may take. Default 5000. */
  timeoutMs?: number;
  /** Retries after the first attempt. Default 2. */
  maxRetries?: number;
  /**
   * What `check` does when Warg stays unreachable. "hold", the default, throws WargUnreachableError so the action does
   * not happen. "allow" answers `approve` with `unrecorded: true`: choose it only where a stopped agent costs more than
   * an unchecked action, and record what happened with `onUnrecorded`.
   */
  onUnreachable?: "hold" | "allow";
  onUnrecorded?: (params: CheckParams) => void;
  fetch?: typeof fetch;
};

const RETRYABLE = new Set([429, 500, 502, 503, 504]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Full jitter: many agents retrying together do not all come back at once. */
const backoff = (attempt: number) => Math.random() * Math.min(2000, 200 * 2 ** attempt);

export class Warg {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly onUnreachable: "hold" | "allow";
  private readonly onUnrecorded?: (params: CheckParams) => void;
  private readonly doFetch: typeof fetch;

  constructor(options: WargOptions = {}) {
    const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
    const apiKey = options.apiKey ?? env?.WARG_API_KEY;
    if (!apiKey) throw new Error("Warg needs an API key. Pass apiKey or set WARG_API_KEY.");
    this.apiKey = apiKey;
    this.baseUrl = (options.baseUrl ?? "https://api.trywarg.com").replace(/\/$/, "");
    this.timeoutMs = options.timeoutMs ?? 5000;
    this.maxRetries = options.maxRetries ?? 2;
    this.onUnreachable = options.onUnreachable ?? "hold";
    this.onUnrecorded = options.onUnrecorded;
    this.doFetch = options.fetch ?? fetch;
  }

  /**
   * Ask before acting. Act only on the outcome returned. Pass your own `idempotencyKey`, derived from a durable id such as
   * an order, if your process can restart between checking and acting, so that the restart gets the same answer.
   */
  async check(params: CheckParams, options: { idempotencyKey?: string } = {}): Promise<CheckResult> {
    try {
      return await this.request<CheckResult>("POST", "/v1/checks", params, options.idempotencyKey ?? crypto.randomUUID());
    } catch (e) {
      if (e instanceof WargError && !RETRYABLE.has(e.status)) throw e;
      if (this.onUnreachable === "hold") throw new WargUnreachableError(e);
      this.onUnrecorded?.(params);
      return { id: null, object: "check", outcome: "approve", reason: "Warg could not be reached, and this agent is set to go ahead.", decision: null, hash: null, unrecorded: true };
    }
  }

  /**
   * After `send_to_person`, waits until someone has decided and the decision can no longer be undone, and returns it.
   * This needs a key with `records:read`. An approved outcome is the go-ahead; with a change, `decision.instead` says what to carry out.
   */
  async waitForDecision(actionId: string, options: { timeoutMs?: number; intervalMs?: number } = {}): Promise<WaitResult> {
    const deadline = Date.now() + (options.timeoutMs ?? 60_000);
    const every = options.intervalMs ?? 2000;
    for (;;) {
      const action = await this.actions.retrieve(actionId);
      if (action.status !== "waiting" && action.decision) {
        const decision = await this.decisions.retrieve(action.decision);
        const left = new Date(decision.final_at).getTime() - Date.now();
        if (left <= 0) return { status: action.status, decision };
        if (Date.now() + left > deadline) return { status: "waiting" };
        await sleep(left + 50);
        continue; // It may have been undone in those seconds, so read it again.
      }
      if (Date.now() + every > deadline) return { status: "waiting" };
      await sleep(every);
    }
  }

  readonly questions = {
    /** What people have asked your agent. An agent's own key can read these. */
    open: (params: { agent?: string; action?: string } = {}) => this.request<Page<Question>>("GET", `/v1/questions${query({ ...params, status: "open" })}`),
    answer: (id: string, answer: string) => this.request<Question>("POST", `/v1/questions/${encodeURIComponent(id)}/answer`, { answer }),
  };

  readonly actions = {
    list: (params: PageParams & { status?: Action["status"]; agent?: string } = {}) => this.request<Page<Action>>("GET", `/v1/actions${query(params)}`),
    retrieve: (id: string) => this.request<Action>("GET", `/v1/actions/${encodeURIComponent(id)}`),
    iterate: (params: { status?: Action["status"]; agent?: string; limit?: number } = {}) => this.all((cursor) => this.actions.list({ ...params, cursor })),
  };

  readonly decisions = {
    list: (params: PageParams & { outcome?: Decision["outcome"]; decided_by?: "policy" | "user" | "timeout" } = {}) => this.request<Page<Decision>>("GET", `/v1/decisions${query(params)}`),
    retrieve: (id: string) => this.request<Decision>("GET", `/v1/decisions/${encodeURIComponent(id)}`),
    iterate: (params: { outcome?: Decision["outcome"]; decided_by?: "policy" | "user" | "timeout"; limit?: number } = {}) => this.all((cursor) => this.decisions.list({ ...params, cursor })),
  };

  readonly agents = {
    list: (params: PageParams = {}) => this.request<Page<Agent>>("GET", `/v1/agents${query(params)}`),
    /** Connects an agent. It starts in Watch only unless `watch_only` is false. Limits are in cents. */
    create: (agent: { name: string; vendor: AgentVendor; limits?: Record<string, number>; watch_only?: boolean; id?: string }) => this.request<Agent>("POST", "/v1/agents", agent),
    retrieve: (id: string) => this.request<AgentDetail>("GET", `/v1/agents/${encodeURIComponent(id)}`),
    update: (id: string, changes: { limits?: Record<string, number>; watch_only?: boolean; status?: "active" | "paused" }) => this.request<Agent>("PATCH", `/v1/agents/${encodeURIComponent(id)}`, changes),
  };

  readonly record = {
    /** Recomputes every hash on the record and reports the first that does not add up. */
    verify: () => this.request<RecordVerification>("GET", "/v1/record/verify"),
    /** The events themselves, oldest first, so you can recompute the hashes yourself. */
    events: (params: PageParams = {}) => this.request<Page<RecordEventItem>>("GET", `/v1/record/events${query(params)}`),
  };

  private async *all<T>(fetchPage: (cursor?: string) => Promise<Page<T>>): AsyncGenerator<T> {
    let cursor: string | undefined;
    do {
      const page = await fetchPage(cursor);
      yield* page.data;
      cursor = page.next_cursor ?? undefined;
    } while (cursor);
  }

  private async request<T>(method: string, path: string, body?: unknown, idempotencyKey?: string): Promise<T> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      if (attempt > 0) {
        const wait = lastError instanceof RetryAfter ? lastError.ms : backoff(attempt);
        await sleep(wait);
      }
      let res: Response;
      try {
        res = await this.doFetch(`${this.baseUrl}${path}`, {
          method,
          headers: { Authorization: `Bearer ${this.apiKey}`, ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}) },
          body: body !== undefined ? JSON.stringify(body) : undefined,
          signal: AbortSignal.timeout(this.timeoutMs),
        });
      } catch (e) {
        lastError = e;
        continue;
      }
      if (res.ok) return (await res.json()) as T;
      const err = await toError(res);
      if (!RETRYABLE.has(res.status)) throw err;
      const after = Number(res.headers.get("retry-after"));
      lastError = after > 0 ? new RetryAfter(after * 1000, err) : err;
    }
    throw lastError instanceof RetryAfter ? lastError.error : lastError;
  }
}

class RetryAfter {
  constructor(
    readonly ms: number,
    readonly error: WargError,
  ) {}
}

function query(params: Record<string, string | number | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined) q.set(k, String(v));
  const s = q.toString();
  return s ? `?${s}` : "";
}

async function toError(res: Response) {
  const requestId = res.headers.get("warg-request-id") ?? undefined;
  try {
    const { error } = (await res.json()) as { error: { code: string; message: string; param?: string } };
    return new WargError(error.message, res.status, error.code, error.param, requestId);
  } catch {
    return new WargError(`Warg answered ${res.status}.`, res.status, "server_error", undefined, requestId);
  }
}
