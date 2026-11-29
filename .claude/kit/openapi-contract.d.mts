// Types of .claude/kit/openapi-contract.mjs from claude-kit, for the project's e2e.
export type OpenApiContractOptions = {
	errorResponse?: string;
};

export declare const checkOpenApi: (document: unknown, options?: OpenApiContractOptions) => string[];
