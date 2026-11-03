import { describe, expect, it } from "vitest";
import config from "@/next.config";

/** What the server promises every browser. Whether the pages still work under it is checked by hand: see the pull request. */
const rules = () => config.headers!();
const find = async (source: string, key: string) => (await rules()).find((r) => r.source === source)!.headers.find((h) => h.key === key)?.value;
const directives = (csp: string) => Object.fromEntries(csp.split("; ").map((d) => [d.split(" ")[0]!, d.split(" ").slice(1)]));

describe("the headers", () => {
  it("tell browsers to use HTTPS for a year, on every subdomain, without committing to the preload list", async () => {
    expect(await find("/:path*", "Strict-Transport-Security")).toBe("max-age=31536000; includeSubDomains");
  });
  it("load nothing from anywhere else", async () => {
    const csp = directives((await find("/:path*", "Content-Security-Policy"))!);
    for (const d of Object.keys(csp)) for (const v of csp[d]!) expect(v, d).toMatch(/^('self'|'none'|'unsafe-inline'|data:|blob:)$/);
    expect(csp["default-src"]).toEqual(["'self'"]);
    expect(csp["connect-src"]).toEqual(["'self'"]);
    expect(csp["frame-ancestors"]).toEqual(["'self'"]);
    expect(csp["object-src"]).toEqual(["'none'"]);
    expect(csp["base-uri"]).toEqual(["'self'"]);
    expect(csp["form-action"]).toEqual(["'self'"]);
  });
  it("never allow eval outside development", async () => {
    expect(await find("/:path*", "Content-Security-Policy")).not.toContain("unsafe-eval");
  });
  it.each(["/v1/:path*", "/api/:path*", "/internal/:path*"])("lock down %s, which only ever answers JSON", async (source) => {
    expect(await find(source, "Content-Security-Policy")).toContain("default-src 'none'");
    expect(await find(source, "Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(await find(source, "X-Frame-Options")).toBe("DENY");
  });
});
