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


/* ------------------------------------------------------------------------------ Warg 3.0: tasks, cases, verdicts */

export type FieldValue = string | number | boolean;
export type Step = { action: string; fields?: Record<string, FieldValue> };
export type GradeField = { name: string; kind: "exact" } | { name: string; kind: "amount"; tolerance: number };
export type Verdict = {
  verdict: "go" | "not_yet";
  graded: number;
  open: number;
  aiRight: number;
  teamRight: number;
  /** How often the AI was right, and the lowest rate the evidence supports, valid however often it is read. */
  rate: number;
  lower: number;
  teamRate: number;
  bar: number;
  /** For not yet: more cases at this rate, or null when more cases alone will not get there. */
  needed: number | null;
  failures: { where: string; cases: number }[];
  aiCaughtTeam: number;
};
/** How far the agent may act without a person: captured and never sent, held for a person, allowed under a limit, or allowed. */
export type AutonomyLevel = "shadow" | "approve" | "limit" | "auto";
export type Autonomy = { level: AutonomyLevel; limit: { field: string; max: number } | null; changed_at: string | null; changed_by: string | null; under_limit: Verdict | null };
export type Task = { id: string; name: string; bar: number; fields: GradeField[]; created_by: string; created_at: string; verdict: Verdict; autonomy: Autonomy };
export type RunReport = { status: "scheduled" | "running" | "done"; progress: number; day: number; days: number; cases: number; verdict: Verdict; byDay: { date: string; opened: number; graded: number; aiRight: number; aiWrong: number; teamWrong: number }[]; disagreements: string[]; feed: { at: string; caseId: string; ref?: string; kind: "opened" | "agent_step" | "outcome"; action?: string; answer?: string; grade?: Grade }[] };
export type Run = { id: string; task_id: string; name: string; starts_at: string; ends_at: string; created_by: string; created_at: string; report: RunReport };
export type Learned = { teachable: number; teamCaught: number; differences: { step: string; field: string; cases: number; sentence: string; examples: string[] }[]; note: string; datasets: { team: number; corrections: number } };
export type Hold = { id: string; task_id: string; case_id: string; step: number; action: string; fields: Record<string, FieldValue>; status: "pending" | "approved" | "rejected"; reason: string | null; decided_by: string | null; decided_at: string | null; created_at: string };
export type Grade = { status: "open" } | { status: "graded"; ai: "right" | "wrong"; team: "right" | "wrong"; aiMisses: string[]; teamMisses: string[]; where?: string };
export type CaseRecord = { id: string; task_id: string; external_id: string; source: "past" | "live"; opened_at: string | null; closed_at: string | null; team: Step[]; ai: Step[]; outcome: { fields: Record<string, FieldValue>; changed?: string } | null; grade: Grade };
export type NewCase = { id: string; opened_at?: string; closed_at?: string; team?: Step[]; ai?: Step[]; outcome?: { fields: Record<string, FieldValue>; changed?: string } };
/**
 * Warg's answer to one write, by the workflow's level. `captured`: recorded and answered with `reply`, never sent.
 * `held`: waiting for a person, see `hold`. `allowed`: go ahead and run it. Warg itself never sends anything.
 */
export type Captured = { case_id: string; step: number; answer: "captured" | "held" | "allowed"; captured: boolean; sent: false; replayed?: boolean; reply?: Record<string, unknown> & { id: string; status: string }; hold?: Hold };

/** One span of an agent's work, for its trace. */
export type Span = { name: string; kind: "llm" | "read"; input?: unknown; output?: unknown; ms?: number; model?: string; tokens?: { in: number; out: number }; cost?: number; text?: string };

/** A held action a person rejected, or that waited longer than the agent was willing to. */
export class HoldNotApproved extends Error {
  constructor(readonly hold: Hold) {
    super(hold.status === "rejected" ? `A person rejected ${hold.action}${hold.reason ? `: ${hold.reason}` : "."}` : `${hold.action} is still waiting for a person.`);
    this.name = "HoldNotApproved";
  }
}

/** One import holds up to this many cases; `tasks.importCases` splits longer lists for you. */
export const MAX_IMPORT_CASES = 5000;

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


  readonly tasks = {
    /** A task to test, with the bar the AI must be proven to reach (0.98 for 98%) and the fields each case is graded on. Needs a signed-in person's session. */
    create: (task: { name: string; bar: number; fields: GradeField[] }) => this.request<Task>("POST", "/v1/tasks", task),
    list: () => this.request<{ data: Task[] }>("GET", "/v1/tasks"),
    /**
     * Moves a workflow on the autonomy ladder. Needs a signed-in person's session. Up is refused with `not_earned` unless
     * the evidence supports it now; down always works. `limit` is a scored field and its most, in the field's units.
     */
    setAutonomy: (id: string, level: AutonomyLevel, limit?: { field: string; max: number }) => this.request<Task>("POST", `/v1/tasks/${encodeURIComponent(id)}/autonomy`, { level, ...(limit ? { limit } : {}) }),
    /** The task, its verdict, and its most recent cases. */
    retrieve: (id: string) => this.request<Task & { cases: CaseRecord[] }>("GET", `/v1/tasks/${encodeURIComponent(id)}`),
    /**
     * Imports cases, past or live, splitting any number into requests of MAX_IMPORT_CASES. A case already imported,
     * by its id, is skipped. Returns the counts and the verdict after the last part.
     */
    importCases: async (taskId: string, cases: NewCase[], options: { source?: "past" | "live" } = {}) => {
      let imported = 0;
      let skipped = 0;
      let verdict: Verdict | undefined;
      for (let i = 0; i < cases.length; i += MAX_IMPORT_CASES) {
        const part = await this.request<{ imported: number; skipped: number; verdict: Verdict }>("POST", `/v1/tasks/${encodeURIComponent(taskId)}/cases`, { source: options.source ?? "past", cases: cases.slice(i, i + MAX_IMPORT_CASES) });
        imported += part.imported;
        skipped += part.skipped;
        verdict = part.verdict;
      }
      return { imported, skipped, verdict };
    },
  };

  readonly cases = {
    retrieve: (id: string) => this.request<CaseRecord>("GET", `/v1/cases/${encodeURIComponent(id)}`),
    /**
     * Records one action the AI tried on a case and returns the reply the real system would give. Nothing is sent. Safe
     * to retry: the same `key`, made once per call here, records the step once.
     */
    capture: (caseId: string, step: Step, options: { key?: string } = {}) => this.request<Captured>("POST", `/v1/cases/${encodeURIComponent(caseId)}/actions`, { action: step.action, fields: step.fields ?? {}, key: options.key ?? crypto.randomUUID() }),
    /**
     * Adds a span to the case's trace: a model call or a read, with what went in and out, how long it took, and for a
     * model, which one and how many tokens. Never graded and never held: only actions are.
     */
    trace: (caseId: string, span: Span) => this.request<{ recorded: true }>("POST", `/v1/cases/${encodeURIComponent(caseId)}/actions`, { action: span.name, fields: {}, kind: span.kind, input: span.input, output: span.output, ms: span.ms, model: span.model, tokens: span.tokens, cost: span.cost, text: span.text }),
    /** What really happened once the case closed. A later outcome replaces an earlier one, and the grade follows. */
    setOutcome: (caseId: string, outcome: { fields: Record<string, FieldValue>; changed?: string }) => this.request<CaseRecord>("POST", `/v1/cases/${encodeURIComponent(caseId)}/outcome`, outcome),
  };

  /**
   * Your agent's own tools, on one case, behind the workflow's autonomy level. Tools named in `writes` go through Warg
   * first; every other tool runs as it does today, so reads see current data. Wrap the tools you already give your agent,
   * whatever framework runs it:
   *
   *   const tools = warg.shadow("cas_...", { lookupOrder, issueRefund }, { writes: ["issueRefund"] });
   *   await tools.issueRefund({ order: "ord_48213", amount: 4200 });
   *
   * In shadow the write is captured and answered as the real system would, and never runs. When a person must approve
   * it, the call waits for them (`holdTimeoutMs`, fifteen minutes unless set) and then runs the real tool, or throws
   * HoldNotApproved. When it is allowed, the real tool runs at once. A write's argument object becomes the step's fields;
   * its action is the tool's name, or `actions[name]` when given.
   */
  shadow<T extends Record<string, (...args: never[]) => unknown>>(caseId: string, tools: T, options: { writes: (keyof T & string)[]; actions?: Partial<Record<keyof T & string, string>>; holdTimeoutMs?: number; /** Record each read in the case's trace. On unless false. */ traceReads?: boolean }): T {
    const writes = new Set<string>(options.writes);
    const unknown = options.writes.filter((w) => typeof tools[w] !== "function");
    if (unknown.length) throw new Error(`Not a tool: ${unknown.join(", ")}.`);
    const out: Record<string, unknown> = {};
    for (const [name, tool] of Object.entries(tools)) {
      out[name] = writes.has(name)
        ? async (...args: never[]) => {
            const a = await this.cases.capture(caseId, { action: options.actions?.[name] ?? name, fields: fieldsOf(args[0]) });
            if (a.answer === "captured") return a.reply;
            if (a.answer === "held") await this.holds.wait(a.hold!.id, { timeoutMs: options.holdTimeoutMs });
            return tool(...args);
          }
        : options.traceReads === false
          ? tool
          : async (...args: never[]) => {
              const began = Date.now();
              const result = await tool(...args);
              // The trace never slows or breaks the agent: recorded in the background, and a failure is ignored.
              void this.cases.trace(caseId, { name, kind: "read", input: args[0], output: result, ms: Date.now() - began }).catch(() => {});
              return result;
            };
    }
    return out as T;
  }

  readonly runs = {
    /** Starts a shadow run on a workflow, now or at `starts_at`, for 1 to 14 days (3 unless set). Needs a signed-in person. */
    create: (taskId: string, run: { name?: string; days?: number; starts_at?: string } = {}) => this.request<Run>("POST", `/v1/tasks/${encodeURIComponent(taskId)}/runs`, run),
    list: (taskId: string) => this.request<{ data: Run[] }>("GET", `/v1/tasks/${encodeURIComponent(taskId)}/runs`),
    /** The run's report, computed when read: status, verdict on its own cases, each day, and its feed. */
    retrieve: (id: string) => this.request<Run>("GET", `/v1/runs/${encodeURIComponent(id)}`),
  };

  readonly learned = {
    /** How the agent differs from the team on cases the outcome shows the team got right, with a note for its builder. */
    retrieve: (taskId: string) => this.request<Learned>("GET", `/v1/tasks/${encodeURIComponent(taskId)}/learned`),
    /** Outcome-checked cases, one object per case: the team's correct work, or the agent's errors beside the team's fix. */
    dataset: async (taskId: string, kind: "team" | "corrections" = "team") => {
      const res = await this.doFetch(`${this.baseUrl}/v1/tasks/${encodeURIComponent(taskId)}/dataset?kind=${kind}`, { headers: { Authorization: `Bearer ${this.apiKey}` }, signal: AbortSignal.timeout(this.timeoutMs) });
      if (!res.ok) throw await toError(res);
      return (await res.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l) as Record<string, unknown>);
    },
  };

  readonly holds = {
    retrieve: (id: string) => this.request<Hold>("GET", `/v1/holds/${encodeURIComponent(id)}`),
    list: (taskId: string) => this.request<{ data: Hold[] }>("GET", `/v1/tasks/${encodeURIComponent(taskId)}/holds`),
    /** A person approves or rejects a held action. Needs a signed-in person's session. A decision is final. */
    decide: (id: string, decision: "approve" | "reject", reason?: string) => this.request<Hold>("POST", `/v1/holds/${encodeURIComponent(id)}/decide`, { decision, ...(reason ? { reason } : {}) }),
    /** Waits until a person decides, reading every `everyMs`. Returns the hold when approved; throws HoldNotApproved otherwise. */
    wait: async (id: string, options: { timeoutMs?: number; everyMs?: number } = {}) => {
      const until = Date.now() + (options.timeoutMs ?? 15 * 60_000);
      for (;;) {
        const h = await this.holds.retrieve(id);
        if (h.status === "approved") return h;
        if (h.status === "rejected" || Date.now() >= until) throw new HoldNotApproved(h);
        await sleep(Math.min(options.everyMs ?? 5000, Math.max(0, until - Date.now())));
      }
    },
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


/** A tool's argument as step fields: its plain values, and nested objects flattened as `a.b`. */
function fieldsOf(args: unknown, prefix = ""): Record<string, FieldValue> {
  const out: Record<string, FieldValue> = {};
  if (args === null || typeof args !== "object") {
    if (typeof args === "string" || typeof args === "number" || typeof args === "boolean") out[prefix || "value"] = args;
    return out;
  }
  for (const [k, v] of Object.entries(args as Record<string, unknown>)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") out[key] = v;
    else if (v && typeof v === "object" && !Array.isArray(v)) Object.assign(out, fieldsOf(v, key));
  }
  return out;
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
