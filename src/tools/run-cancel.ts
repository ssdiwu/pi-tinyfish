import type { ToolDefinition } from "@earendil-works/pi-coding-agent";
import { Type, type Static } from "typebox";
import { readConfig, resolveApiKey } from "../config.js";
import { cancelRun, getRun } from "../api.js";
import { Text } from "@earendil-works/pi-tui";

// ---------------------------------------------------------------------------
// Parameters schema
// ---------------------------------------------------------------------------

const RunCancelParams = Type.Object({
  runId: Type.String({ description: "The ID of the automation run to cancel" }),
});

type RunCancelParamsType = Static<typeof RunCancelParams>;

// ---------------------------------------------------------------------------
// Tool definition
// ---------------------------------------------------------------------------

export const tinyfish_run_cancel: ToolDefinition<typeof RunCancelParams, Record<string, unknown>> = {
  name: "tinyfish_run_cancel",
  label: "TinyFish Cancel Run",
  description:
    "Request cancellation of an in-progress or pending TinyFish Agent automation run, then confirm the run's status with the service.",
  promptSnippet: "Cancel a running or pending automation run to stop execution and save resources",
  promptGuidelines: [
    "Use tinyfish_run_cancel when a tinyfish_agent_run is taking too long or no longer needed.",
    "Always confirm with the user before cancelling a run unless they explicitly asked to stop.",
    "A cancel request is not a confirmed stop: when the result reports the run is not cancelled, tell the user the run may still be active instead of claiming it stopped.",
  ],
  parameters: RunCancelParams,

  async execute(_id: string, params: RunCancelParamsType) {
    const config = await readConfig();
    const apiKey = resolveApiKey(config);
    if (!apiKey) {
      return {
        content: [
          { type: "text" as const, text: "TinyFish API key not configured. Run /tinyfish-login to set it up." },
        ],
        details: {},
      };
    }

    await cancelRun(apiKey, params.runId);

    // The DELETE only asks the service to stop the run. Read the run back and
    // report what the service actually reports, never a guessed local state.
    let status: string | undefined;
    try {
      status = (await getRun(apiKey, params.runId)).status;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return {
        content: [
          {
            type: "text" as const,
            text:
              `Cancellation request for run ${params.runId} was sent, but the service status could not be read back (${reason}).\n` +
              `The run is not confirmed as stopped — check it with tinyfish_run_get before assuming it is.`,
          },
        ],
        details: { runId: params.runId, cancelled: false, error: reason },
      };
    }

    if (status === "CANCELLED") {
      return {
        content: [
          { type: "text" as const, text: `Run ${params.runId} has been cancelled.` },
        ],
        details: { runId: params.runId, cancelled: true, status },
      };
    }

    return {
      content: [
        {
          type: "text" as const,
          text:
            `Cancellation requested for run ${params.runId}; the service still reports ${status}.\n` +
            `The run is not confirmed as stopped — check it with tinyfish_run_get.`,
        },
      ],
      details: { runId: params.runId, cancelled: false, status },
    };
  },

  // Terminal state in one short line — but only green when the service confirms it.
  renderResult(result, _options, theme) {
    const runId = (result.details?.runId as string | undefined) ?? "unknown";
    if (result.details?.cancelled === true) {
      return new Text(theme.fg("success", `🚫 Run ${runId} cancelled`), 0, 0);
    }
    const status = result.details?.status as string | undefined;
    const suffix = status ? ` — service reports ${status}` : " — status unconfirmed";
    return new Text(theme.fg("warning", `⚠️ Run ${runId} not confirmed cancelled${suffix}`), 0, 0);
  },
};
