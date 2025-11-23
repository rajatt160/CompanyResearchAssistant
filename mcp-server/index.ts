import { accountPlanTools } from './tools/account-plan';
import { researchTools } from './tools/research';
import { handleGetAccountPlan, handleUpdateAccountPlan } from './handlers/account-plan';
import { handleSearchCompanyWeb, handleGetCompanyNews } from './handlers/research';
import { MCPTool } from '@/types';

// MCP Server implementation
// This can be run as a standalone server or integrated into the Next.js API routes

export interface MCPRequest {
  method: string;
  params?: any;
}

export interface MCPResponse {
  result?: any;
  error?: {
    code: number;
    message: string;
  };
}

export class MCPServer {
  private tools: Map<string, MCPTool> = new Map();
  private handlers: Map<string, (args: any) => Promise<any>> = new Map();

  constructor() {
    // Register all tools
    [...accountPlanTools, ...researchTools].forEach(tool => {
      this.tools.set(tool.name, tool);
    });

    // Register handlers
    this.handlers.set('get_account_plan', handleGetAccountPlan);
    this.handlers.set('update_account_plan', handleUpdateAccountPlan);
    this.handlers.set('search_company_web', handleSearchCompanyWeb);
    this.handlers.set('get_company_news', handleGetCompanyNews);
  }

  async listTools(): Promise<MCPTool[]> {
    return Array.from(this.tools.values());
  }

  async callTool(name: string, args: any): Promise<any> {
    const handler = this.handlers.get(name);
    if (!handler) {
      throw new Error(`Unknown tool: ${name}`);
    }

    try {
      const result = await handler(args);
      return result;
    } catch (error) {
      console.error(`Error calling tool ${name}:`, error);
      throw error;
    }
  }

  async handleRequest(request: MCPRequest): Promise<MCPResponse> {
    try {
      switch (request.method) {
        case 'tools/list':
          return {
            result: {
              tools: await this.listTools(),
            },
          };

        case 'tools/call':
          if (!request.params?.name || !request.params?.arguments) {
            return {
              error: {
                code: -32602,
                message: 'Invalid params: name and arguments required',
              },
            };
          }

          const result = await this.callTool(request.params.name, request.params.arguments);
          return {
            result: {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify(result, null, 2),
                },
              ],
            },
          };

        default:
          return {
            error: {
              code: -32601,
              message: `Method not found: ${request.method}`,
            },
          };
      }
    } catch (error) {
      return {
        error: {
          code: -32000,
          message: error instanceof Error ? error.message : 'Internal error',
        },
      };
    }
  }
}

// Export singleton instance
export const mcpServer = new MCPServer();

