// Type declarations for tensorgrid-mcp/tools (kept so TypeScript users of the earlier TypeScript build keep their types).
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
export type ApiResult = {
    status: number;
    body: any;
    headers?: Record<string, string>;
};
export type ApiOptions = {
    body?: unknown;
    headers?: Record<string, any>;
};
export type Api = (method: string, path: string, opts?: ApiOptions) => Promise<ApiResult>;
export declare const PARTNER_INPUT_NAMES: string[];
export declare const TOOL_NAMES: readonly string[];
export declare const RESOURCE_URIS: readonly string[];
export declare const PROMPT_NAMES: readonly string[];
export declare const DIRECT_TOOL_NAMES: readonly string[];
export declare const SERVER_INSTRUCTIONS: string;
export declare function defaultIdemKey(tool: string, a?: Record<string, unknown>, fp?: string | null): string;
export declare function registerTools(server: McpServer, api: Api, { partnerJobs }?: {
    partnerJobs?: boolean;
}): void;
export declare function registerDirectTools(server: McpServer, api: Api): void;
