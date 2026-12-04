import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import * as path from "node:path";
import * as fs from "node:fs/promises";
import * as os from "node:os";

// Mock fetch globally before importing the tool: cancel + status read-back both go through it.
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

const PROJECT_ROOT = path.resolve(import.meta.dirname ?? ".", "..");
const runCancelPath = path.join(PROJECT_ROOT, "src", "tools", "run-cancel.ts");

const RUN_ID = "run_abc";

type CancelResult = {
  content: { type: string; text?: string }[];
  details: Record<string, unknown>;
};

async function loadTool() {
  const mod = await import(runCancelPath);
  return mod.tinyfish_run_cancel as {
    execute: (id: string, params: Record<string, unknown>) => Promise<CancelResult>;
    renderResult: (result: CancelResult, options: { expanded: boolean }, theme: unknown) => unknown;
  };
}

function textOf(result: CancelResult): string {
  return result.content
    .filter((c) => c.type === "text")
    .map((c) => c.text ?? "")
    .join("\n");
}

/** Fake theme that tags each string with the color token it was rendered in. */
const taggedTheme = { fg: (color: string, text: string) => `[${color}]${text}` };

function plainText(rendered: unknown): string {
  // Text instances expose their content via .text / .content depending on version.
  const node = rendered as { text?: string; content?: string };
  return node.text ?? node.content ?? String(rendered);
}

describe("tinyfish_run_cancel — read back the service status after the DELETE", () => {
  let tmpDir: string;
  let originalEnvDir: string | undefined;
  let originalApiKeyEnv: string | undefined;

  beforeEach(async () => {
    mockFetch.mockReset();
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "pi-tinyfish-cancel-test-"));
    originalEnvDir = process.env.PI_CODING_AGENT_DIR;
    originalApiKeyEnv = process.env.TINYFISH_API_KEY;
    process.env.PI_CODING_AGENT_DIR = tmpDir;
    process.env.TINYFISH_API_KEY = "tf_test_key";
  });

  afterEach(() => {
    process.env.PI_CODING_AGENT_DIR = originalEnvDir;
    if (originalApiKeyEnv !== undefined) {
      process.env.TINYFISH_API_KEY = originalApiKeyEnv;
    } else {
      delete process.env.TINYFISH_API_KEY;
    }
    fs.rm(tmpDir, { recursive: true }).catch(() => {});
  });

  it("reports success when the service reads back CANCELLED", async () => {
    mockFetch
      .mockResolvedValueOnce(Response.json({})) // DELETE /v1/runs/:id
      .mockResolvedValueOnce(
        Response.json({ id: RUN_ID, goal: "g", url: "u", status: "CANCELLED" }), // GET read-back
      );

    const tool = await loadTool();
    const result = await tool.execute("call-id", { runId: RUN_ID });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[0][1].method).toBe("DELETE");
    expect(mockFetch.mock.calls[1][1].method).toBe("GET");
    expect(mockFetch.mock.calls[1][0]).toContain(`/v1/runs/${RUN_ID}`);

    expect(textOf(result)).toContain(`Run ${RUN_ID} has been cancelled.`);
    expect(result.details.cancelled).toBe(true);
    expect(result.details.status).toBe("CANCELLED");
  });

  it("does not claim cancellation when the service still reports RUNNING", async () => {
    mockFetch
      .mockResolvedValueOnce(Response.json({}))
      .mockResolvedValueOnce(Response.json({ id: RUN_ID, goal: "g", url: "u", status: "RUNNING" }));

    const tool = await loadTool();
    const result = await tool.execute("call-id", { runId: RUN_ID });

    const text = textOf(result);
    expect(text).not.toContain("has been cancelled");
    expect(text).toContain("Cancellation requested");
    expect(text).toContain("RUNNING");
    expect(result.details.cancelled).toBe(false);
    expect(result.details.status).toBe("RUNNING");
  });

  it("reports an unconfirmed cancellation when the read-back request throws", async () => {
    mockFetch
      .mockResolvedValueOnce(Response.json({}))
      .mockRejectedValueOnce(new Error("socket hang up"));

    const tool = await loadTool();
    const result = await tool.execute("call-id", { runId: RUN_ID });

    const text = textOf(result);
    expect(text).not.toContain("has been cancelled");
    expect(text).toContain("could not be read back");
    expect(text).toContain("socket hang up");
    expect(result.details.cancelled).toBe(false);
  });

  it("renders the confirmed case as success and the unconfirmed case as a warning", async () => {
    mockFetch
      .mockResolvedValueOnce(Response.json({}))
      .mockResolvedValueOnce(Response.json({ id: RUN_ID, goal: "g", url: "u", status: "CANCELLED" }));

    const tool = await loadTool();
    const confirmed = await tool.execute("call-id", { runId: RUN_ID });
    const confirmedLine = plainText(
      tool.renderResult(confirmed, { expanded: false }, taggedTheme),
    );
    expect(confirmedLine).toContain("[success]");
    expect(confirmedLine).toContain("cancelled");

    mockFetch
      .mockResolvedValueOnce(Response.json({}))
      .mockResolvedValueOnce(Response.json({ id: RUN_ID, goal: "g", url: "u", status: "PENDING" }));

    const pending = await tool.execute("call-id", { runId: RUN_ID });
    const pendingLine = plainText(tool.renderResult(pending, { expanded: false }, taggedTheme));
    expect(pendingLine).toContain("[warning]");
    expect(pendingLine).not.toContain("[success]");
    expect(pendingLine).toContain("PENDING");
  });
});
