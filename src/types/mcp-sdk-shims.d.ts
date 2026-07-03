// The installed @modelcontextprotocol/sdk build does not ship .d.ts files for
// these deep subpath imports in every environment (registry/packaging
// inconsistency observed 2026-07-03). This is a minimal ambient shim so our
// own code stays strict while the SDK's own types are unavailable. If a
// future SDK version ships proper types for these subpaths, this file can be
// deleted — TypeScript will just prefer the real declarations.

declare module "@modelcontextprotocol/sdk/server/mcp.js" {
  export class McpServer {
    constructor(info: { name: string; version: string });
    tool(
      name: string,
      schema: Record<string, unknown>,
      handler: (...args: any[]) => any,
    ): void;
    connect(transport: unknown): Promise<void>;
  }
}

declare module "@modelcontextprotocol/sdk/server/stdio.js" {
  export class StdioServerTransport {
    constructor();
  }
}
