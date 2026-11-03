/** Errors on the demo's connections, with what to do about each. */
export const connectionErrors: Record<string, { at: string; code: string; text: string; fix: string }[]> = {
  NetSuite: [
    { at: "2026-10-18T09:12:00-04:00", code: "401 Unauthorized", text: "NetSuite rejected the webhook because the API token expired.", fix: "Warg retries every 5 minutes. Reconnect NetSuite with a new token to clear it." },
    { at: "2026-10-18T09:17:00-04:00", code: "401 Unauthorized", text: "Retry rejected for the same reason.", fix: "Reconnect NetSuite." },
  ],
};
