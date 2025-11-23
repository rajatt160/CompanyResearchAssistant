import { MCPTool } from '@/types';

export const researchTools: MCPTool[] = [
  {
    name: 'search_company_web',
    description: 'Searches the web for information about a company. Use this to gather information about company overview, recent news, strategic initiatives, key stakeholders, market position, and industry trends. Returns structured search results that can be used to populate account plan sections.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query about the company (e.g., "ACME Corp data platform strategy", "Microsoft cloud initiatives 2024")',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_company_news',
    description: 'Retrieves recent news and articles about a company from the web. Useful for finding recent funding, acquisitions, leadership changes, product launches, and strategic announcements.',
    inputSchema: {
      type: 'object',
      properties: {
        domain: {
          type: 'string',
          description: 'Company domain or name (e.g., "acme.com", "Microsoft")',
        },
        since: {
          type: 'string',
          description: 'Date to search from (ISO format: YYYY-MM-DD)',
        },
      },
      required: ['domain'],
    },
  },
];

