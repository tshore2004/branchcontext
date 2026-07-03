import { randomUUID } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { GetHandoffInputShape, HandoffEntrySchema, LogHandoffInputShape } from "./schema.js";
import { appendEntry, getCurrentBranch, getHeadSha, readEntries } from "./storage.js";

const server = new McpServer({ name: "branchcontext", version: "0.1.0" });

server.tool(
  "get_handoff",
  GetHandoffInputShape,
  async ({ branch }) => {
    const targetBranch = branch ?? getCurrentBranch();
    const entries = readEntries(targetBranch);

    if (entries.length === 0) {
      return {
        content: [
          {
            type: "text" as const,
            text: `No handoff history for branch "${targetBranch}" yet. This is the first session on this branch.`,
          },
        ],
      };
    }

    const rendered = entries
      .map((e, i) => {
        const lines = [
          `Session ${i + 1} (${e.agent}${e.model ? `/${e.model}` : ""}, ${e.timestamp}):`,
          `  Summary: ${e.summary}`,
        ];
        if (e.decisions.length) lines.push(`  Decisions: ${e.decisions.join("; ")}`);
        if (e.risksFlagged.length) lines.push(`  Risks flagged: ${e.risksFlagged.join("; ")}`);
        if (e.todos.length) lines.push(`  Remaining TODOs: ${e.todos.join("; ")}`);
        if (e.filesTouched.length) lines.push(`  Files touched: ${e.filesTouched.join(", ")}`);
        return lines.join("\n");
      })
      .join("\n\n");

    return { content: [{ type: "text" as const, text: rendered }] };
  },
);

server.tool(
  "log_handoff",
  LogHandoffInputShape,
  async (input) => {
    const branch = getCurrentBranch();
    const entry = HandoffEntrySchema.parse({
      id: randomUUID(),
      branch,
      baseCommit: getHeadSha(),
      timestamp: new Date().toISOString(),
      agent: input.agent,
      model: input.model,
      summary: input.summary,
      decisions: input.decisions ?? [],
      risksFlagged: input.risksFlagged ?? [],
      todos: input.todos ?? [],
      filesTouched: input.filesTouched ?? [],
    });

    appendEntry(entry);

    return {
      content: [
        {
          type: "text" as const,
          text: `Logged handoff entry for branch "${branch}".`,
        },
      ],
    };
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("branchcontext MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error in branchcontext MCP server:", error);
  process.exit(1);
});
