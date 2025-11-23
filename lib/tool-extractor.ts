import { MCPTool } from '@/types';

/**
 * Extracts tool call intentions from AI responses
 * This is a simple heuristic-based approach
 * In production, you'd use proper function calling APIs
 */
export function extractToolIntent(message: string, userMessage: string): {
  tool?: string;
  args?: any;
} | null {
  const lowerMessage = message.toLowerCase();
  const lowerUserMessage = userMessage.toLowerCase();

  // Extract company name from user message
  const companyMatch = userMessage.match(/(?:for|about|research|search|create.*plan.*for)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)/i);
  const companyName = companyMatch ? companyMatch[1].trim() : null;
  const companyId = companyName ? companyName.toLowerCase().replace(/\s+/g, '-') : 'unknown';

  // Pattern 1: Search/research intent
  if (
    lowerMessage.includes('search') ||
    lowerMessage.includes('research') ||
    lowerMessage.includes('looking up') ||
    lowerMessage.includes('finding information') ||
    lowerUserMessage.includes('research') ||
    lowerUserMessage.includes('search')
  ) {
    const query = companyName 
      ? `${companyName} company overview strategy initiatives`
      : userMessage;
    
    return {
      tool: 'search_company_web',
      args: { query },
    };
  }

  // Pattern 2: Get account plan
  if (
    lowerMessage.includes('get account plan') ||
    lowerMessage.includes('fetch account plan') ||
    lowerMessage.includes('retrieve account plan') ||
    lowerUserMessage.includes('show account plan') ||
    lowerUserMessage.includes('view account plan')
  ) {
    return {
      tool: 'get_account_plan',
      args: { company_id: companyId },
    };
  }

  // Pattern 3: Update account plan
  if (
    lowerMessage.includes('update') ||
    lowerMessage.includes('modify') ||
    lowerMessage.includes('change') ||
    lowerUserMessage.includes('update') ||
    lowerUserMessage.includes('edit')
  ) {
    // Try to extract which section to update
    const sections = [
      'company_overview',
      'industry_and_market',
      'strategic_initiatives',
      'key_stakeholders',
      'pain_points',
      'opportunities_for_us',
      'risks_and_objections',
      'entry_strategy_and_next_steps',
    ];

    const sectionMatch = sections.find(section => 
      lowerMessage.includes(section.replace(/_/g, ' ')) ||
      lowerUserMessage.includes(section.replace(/_/g, ' '))
    );

    // For now, return a generic update intent
    // The AI will need to provide the actual update content
    return {
      tool: 'get_account_plan',
      args: { company_id: companyId },
    };
  }

  // Pattern 4: Get company news
  if (
    lowerMessage.includes('news') ||
    lowerMessage.includes('recent articles') ||
    lowerUserMessage.includes('news')
  ) {
    return {
      tool: 'get_company_news',
      args: {
        domain: companyName ? `${companyName.toLowerCase().replace(/\s+/g, '')}.com` : 'unknown.com',
        since: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Last 90 days
      },
    };
  }

  return null;
}

