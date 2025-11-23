import { MCPTool } from '@/types';

export const accountPlanTools: MCPTool[] = [
  {
    name: 'get_account_plan',
    description: 'Retrieves an existing account plan for a company. Returns the full account plan JSON with all sections including company_overview, industry_and_market, strategic_initiatives, key_stakeholders, pain_points, opportunities_for_us, risks_and_objections, and entry_strategy_and_next_steps.',
    inputSchema: {
      type: 'object',
      properties: {
        company_id: {
          type: 'string',
          description: 'The unique identifier for the company (e.g., "acme", "microsoft", "swiggy")',
        },
      },
      required: ['company_id'],
    },
  },
  {
    name: 'update_account_plan',
    description: 'Updates an account plan for a company. Supports partial updates - you can update only specific sections. If the plan does not exist, it will be created. Use this when the user requests changes to specific sections of the account plan.',
    inputSchema: {
      type: 'object',
      properties: {
        company_id: {
          type: 'string',
          description: 'The unique identifier for the company',
        },
        updates: {
          type: 'object',
          description: 'Partial updates to the account plan. Only include the fields you want to update.',
          properties: {
            company_overview: { type: 'string' },
            industry_and_market: { type: 'string' },
            strategic_initiatives: { type: 'string' },
            key_stakeholders: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  role: { type: 'string' },
                  department: { type: 'string' },
                  influence: { type: 'string' },
                },
              },
            },
            pain_points: { type: 'string' },
            opportunities_for_us: { type: 'string' },
            risks_and_objections: { type: 'string' },
            entry_strategy_and_next_steps: { type: 'string' },
          },
        },
      },
      required: ['company_id', 'updates'],
    },
  },
];

