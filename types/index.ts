export interface AccountPlan {
  company_id: string;
  company_overview?: string;
  industry_and_market?: string;
  strategic_initiatives?: string;
  key_stakeholders?: Stakeholder[];
  pain_points?: string;
  opportunities_for_us?: string;
  risks_and_objections?: string;
  entry_strategy_and_next_steps?: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface Stakeholder {
  name: string;
  role: string;
  department?: string;
  influence?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  tool_calls?: ToolCall[];
  accountPlan?: AccountPlan;
}

export interface ToolCall {
  name: string;
  arguments: Record<string, any>;
  result?: any;
}

export interface MCPTool {
  name: string;
  description: string;
  inputSchema: {
    type: string;
    properties: Record<string, any>;
    required?: string[];
  };
}

export interface ResearchResult {
  query: string;
  results: Array<{
    title: string;
    snippet: string;
    url?: string;
    source?: string;
  }>;
  conflicts?: string[];
}

export interface ConflictInfo {
  field: string;
  values: string[];
  sources: string[];
}

