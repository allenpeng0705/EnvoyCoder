interface McpToolDefinition {
  name: string
  inputSchema: unknown
}
export function compareOasisMcpCatalog(
  expected: readonly McpToolDefinition[],
  actual: readonly McpToolDefinition[],
): string[]
export function checkOasisMcp(harness: string, marker: string): Promise<void>
