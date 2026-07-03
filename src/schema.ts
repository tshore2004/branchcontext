import { z } from "zod";

export const HandoffEntrySchema = z.object({
  id: z.string().uuid(),
  branch: z.string(),
  baseCommit: z.string(),
  timestamp: z.string(),
  agent: z.string(),
  model: z.string().optional(),
  summary: z.string(),
  decisions: z.array(z.string()).default([]),
  risksFlagged: z.array(z.string()).default([]),
  todos: z.array(z.string()).default([]),
  filesTouched: z.array(z.string()).default([]),
});

export type HandoffEntry = z.infer<typeof HandoffEntrySchema>;

// Input shape for the log_handoff tool. id / branch / baseCommit / timestamp
// are filled in server-side, not supplied by the caller.
export const LogHandoffInputShape = {
  agent: z
    .string()
    .describe("Which agent or human is logging this entry, e.g. claude-code, cursor, human"),
  model: z.string().optional().describe("Model name if applicable, e.g. claude-sonnet-5"),
  summary: z.string().describe("1-3 sentence summary of what this session did"),
  decisions: z.array(z.string()).optional().describe("Key decisions made this session"),
  risksFlagged: z
    .array(z.string())
    .optional()
    .describe("Risks or concerns worth flagging to the next session or a reviewer"),
  todos: z.array(z.string()).optional().describe("Remaining work for the next session"),
  filesTouched: z.array(z.string()).optional().describe("Files touched this session"),
};

export const GetHandoffInputShape = {
  branch: z
    .string()
    .optional()
    .describe("Branch to fetch handoff history for; defaults to the current branch"),
};
