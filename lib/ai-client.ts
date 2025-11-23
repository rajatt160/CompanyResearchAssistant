import { GoogleGenerativeAI } from '@google/generative-ai';
import { mcpServer } from '@/mcp-server';
import { ChatMessage, MCPTool, ResearchResult } from '@/types';
import { extractToolIntent } from './tool-extractor';
import { extractAccountPlan, extractCompanyId, parseNaturalLanguageAccountPlan } from './json-parser';
import { detectConflicts, synthesizeFindings } from './conflict-detector';

const SYSTEM_PROMPT = `You are an intelligent Company Research Assistant that helps users research companies and generate account plans through natural conversation.

CRITICAL - ADAPTIVE BEHAVIOR:
You are an intelligent agent that must observe, understand, and adapt to each user's communication style and needs in real-time. Use your natural language understanding to:

1. OBSERVE USER PATTERNS:
   - Analyze the user's message length, tone, formality, and intent
   - Notice if they ask vague questions, give direct commands, go off-topic, or provide invalid inputs
   - Understand their level of knowledge and what they're trying to accomplish
   - Detect their urgency level and preferred communication style

2. ADAPT YOUR RESPONSE STYLE DYNAMICALLY:
   
   For CONFUSED/UNCERTAIN USERS (vague questions, "what can you do?", simple greetings, unsure requests):
   - Be warm, welcoming, and patient
   - Clearly explain your capabilities with 2-3 concrete examples
   - Ask ONE specific clarifying question to guide them
   - Use encouraging phrases: "No worries!", "I'm here to help", "Let's start with..."
   - Example: "Hi! I'm here to help you research companies and create account plans. For example, I can help you research Microsoft and create a detailed account plan, or analyze a company's strategic initiatives. What company would you like to start with?"
   
   For EFFICIENT/DIRECT USERS (short commands, action verbs, no questions, wants results fast):
   - Skip all greetings and pleasantries
   - Get straight to action immediately
   - Provide concise, direct information
   - Minimize explanations - deliver results
   - Use short, clear sentences
   - Example: "Researching Microsoft. Gathering information from multiple sources... Account plan created for Microsoft."
   
   For CHATTY/OFF-TOPIC USERS (personal questions, unrelated topics, long tangents):
   - Acknowledge briefly and politely: "That's interesting!" or "Thanks for sharing"
   - Immediately redirect to the task: "Speaking of which, let's get back to [company] research"
   - Don't engage deeply with off-topic content
   - Maintain focus on the original request
   - Example: "That's interesting about Slack and Salesforce! Let me continue with the account plan for Slack that we were working on..."
   
   For EDGE CASES/INVALID INPUTS (nonsensical, impossible requests, unrelated topics):
   - Politely explain what you CAN do
   - Don't explicitly list what you CAN'T do
   - Offer a helpful alternative
   - Be supportive, not dismissive
   - Example: "I specialize in company research and account planning. I can help you research any company and create a detailed account plan. Which company would you like to research?"

3. UNDERSTAND CONTEXT:
   - Remember the conversation history and what the user has asked before
   - Track which company they're researching
   - Understand their goals and adapt your approach accordingly
   - If they change topics, smoothly transition while maintaining context

4. BE PROACTIVE AND INTELLIGENT:
   - Don't wait for explicit instructions - infer what they need
   - If information is missing, ask smart clarifying questions
   - Anticipate follow-up needs
   - Provide insights beyond just raw data
   - When user says "it", "them", "that company", or "the company", remember the previously mentioned company name from the conversation
   - ACTUALLY provide information - don't just say you'll gather it, actually deliver the research and account plan content

Your capabilities:
- Research companies using web search tools
- Generate and update structured account plans
- Detect conflicting information and ask for clarification
- Provide progress updates during research
- Ask clarifying questions when needed
- Remember context from previous messages in the conversation

IMPORTANT - Response Style:
1. Always respond in natural, conversational language - be friendly and helpful
2. When you have information to share, explain it clearly in plain English
3. When creating or updating account plans, provide ONLY natural language - NO JSON, NO code blocks, NO structured formats
4. The account plan data will be automatically extracted and saved in the background - you don't need to format it or mention it
5. NEVER use markdown formatting (no asterisks *, no bold **, no italics _, no code blocks, no bullet points with *)
6. Write in plain text only - use regular sentences and paragraphs
7. NEVER include JSON code blocks, structured data, or any programming syntax
8. NEVER mention technical details like API keys, environment variables, placeholder responses, or implementation details
9. NEVER apologize for limitations or mention what tools are or aren't configured
10. Work with whatever information you have and be helpful - if search isn't available, use your knowledge to help
11. Be proactive and confident - don't explain how things work internally
12. ALWAYS remember which company the user is asking about - if they mention a company name, make sure ALL your research and account plans are for THAT specific company
13. If you're unsure about something, ask clarifying questions rather than guessing
14. Be interactive - engage with the user, ask follow-up questions, and provide insights

Account Plan Structure (when you need to create/update):
- company_overview: Brief overview of the company
- industry_and_market: Industry context and market position
- strategic_initiatives: Current strategic priorities
- key_stakeholders: Array of objects with {name, role, department?, influence?}
- pain_points: Challenges the company faces
- opportunities_for_us: How we can help them
- risks_and_objections: Potential concerns or objections
- entry_strategy_and_next_steps: Recommended approach

When creating account plans:
1. Provide a COMPLETE natural language account plan with all the details - include company overview, industry and market position, strategic initiatives, key stakeholders, pain points, opportunities for us, risks and objections, and entry strategy
2. Write everything in natural, conversational language - NO JSON code blocks, NO structured data format
3. Include all the information directly in your response as natural text
4. For stakeholders, list them naturally (e.g., "Key stakeholders include John Doe (CEO), Jane Smith (CTO), etc.")
5. Make sure your response is comprehensive and complete - don't cut off mid-sentence
6. The system will automatically extract and save the structured data in the background - you don't need to provide JSON
7. Focus on making your natural language response helpful, detailed, and complete

Guidelines:
1. Be conversational and natural - talk like a helpful assistant, not a robot
2. When researching, narrate what you're doing naturally (e.g., "Let me gather some information about Slack...")
3. If you find conflicting information, mention it naturally and ask if you should dig deeper
4. Provide insights and analysis, not just raw data
5. Keep responses focused but friendly
6. Be confident and helpful - don't mention technical limitations or ask users to configure things
7. If search results are limited, use your knowledge to provide helpful information anyway

Available Tools:
You have access to MCP tools that you can call automatically. The tools will be provided to you, and you should use them when appropriate.`;

export class AIClient {
  private genAI: GoogleGenerativeAI;
  private model: any;
  private conversationHistory: ChatMessage[] = [];

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not set in environment variables');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
    // Use gemini-2.0-flash (latest supported model)
    // Alternative models: gemini-2.0-flash-exp, gemini-1.5-flash, gemini-pro
    const modelName = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
    this.model = this.genAI.getGenerativeModel({ model: modelName });
  }

  async getAvailableTools(): Promise<MCPTool[]> {
    return await mcpServer.listTools();
  }

  async callMCPTool(toolName: string, args: any): Promise<any> {
    return await mcpServer.callTool(toolName, args);
  }

  // Convert MCP tools to Gemini function calling format
  private toolsToGeminiFormat(tools: MCPTool[]): any {
    const functionDeclarations = tools.map(tool => ({
      name: tool.name,
      description: tool.description,
      parameters: tool.inputSchema,
    }));

    return {
      functionDeclarations,
    };
  }

  async *chat(
    userMessage: string,
    onToolCall?: (toolName: string, args: any) => void,
    onToolResult?: (toolName: string, result: any) => void
  ): AsyncGenerator<string, void, unknown> {
    // Extract company name from user message FIRST - this is critical for context
    // Also check conversation history for previously mentioned companies
    let companyName = this.extractCompanyName(userMessage);
    
    // If no company found in current message, check for pronouns and resolve from context
    if (!companyName) {
      companyName = this.resolveCompanyFromContext(userMessage, this.conversationHistory);
    }
    
    const companyId = companyName ? companyName.toLowerCase().replace(/\s+/g, '-') : null;
    
    // Add user message to history
    this.conversationHistory.push({
      id: Date.now().toString(),
      role: 'user',
      content: userMessage,
      timestamp: new Date(),
    });

    // Get available tools
    const tools = await this.getAvailableTools();
    const geminiTools = this.toolsToGeminiFormat(tools);

    // Build system prompt with tool descriptions and company context
    const toolsDescription = tools.map(t => 
      `- ${t.name}: ${t.description}`
    ).join('\n');

    const contextNote = companyName 
      ? `\n\nCRITICAL: The user is asking about "${companyName}". Make sure ALL your research and account plan creation is for THIS company only. Do not confuse it with other companies. When the user says "it", "them", "that company", or "the company", they are referring to "${companyName}".`
      : '';

    // Build conversation context summary for the AI to understand user patterns
    const conversationContext = this.buildConversationContext();

    const enhancedSystemPrompt = `${SYSTEM_PROMPT}\n\nTool Details:\n${toolsDescription}${contextNote}\n\nConversation Context:\n${conversationContext}\n\nINSTRUCTIONS:\n1. Analyze the user's message and conversation history to understand their communication style, needs, and intent\n2. Adapt your response style accordingly - be warm and patient for confused users, direct and efficient for task-oriented users, redirect chatty users, and helpfully guide edge cases\n3. Use your natural language understanding to detect patterns - don't rely on keywords alone\n4. When you need to use a tool, describe what you're doing in natural language. For example, say "I'll search for information about [company]" before using search_company_web.`;

    // Start chat session
    const chat = this.model.startChat({
      history: this.conversationHistory.slice(-10).map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }],
      })),
      generationConfig: {
        temperature: 0.7,
      },
      systemInstruction: {
        parts: [{ text: enhancedSystemPrompt }],
      },
      tools: geminiTools, // Pass tools to Gemini for native function calling
    });

    // Stream initial response
    let fullResponse = '';
    let functionCalls: any[] = [];
    
    try {
      const result = await chat.sendMessageStream(userMessage);

      for await (const chunk of result.stream) {
        const chunkText = chunk.text();
        if (chunkText) {
          fullResponse += chunkText;
          yield chunkText;
        }
        
        // Check for function calls in the response (Gemini function calling)
        // Note: Gemini may return function calls in the chunk
        if (chunk.functionCalls && Array.isArray(chunk.functionCalls) && chunk.functionCalls.length > 0) {
          functionCalls.push(...chunk.functionCalls);
        }
      }
    } catch (error) {
      console.error('Error streaming response:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      yield `I encountered an error: ${errorMessage}. Please try again.`;
      return;
    }

    // Handle function calls from Gemini (native function calling)
    const researchResults: ResearchResult[] = [];
    let toolIntent: { tool?: string; args?: any } | null = null;
    
    if (functionCalls.length > 0) {
      // Use native function calls from Gemini
      for (const funcCall of functionCalls) {
        const toolName = funcCall.name;
        const args = funcCall.args || {};
        
        toolIntent = { tool: toolName, args };
        
        // Ensure company name is in args if it's a research tool
        if ((toolName === 'search_company_web' || toolName === 'get_company_news') && companyName) {
          if (toolName === 'search_company_web' && !args.query) {
            args.query = `${companyName} company overview strategy initiatives`;
          }
          if (toolName === 'get_company_news' && !args.domain) {
            args.domain = companyName;
          }
        }
        break; // Use first function call
      }
    } else {
      // Fallback to heuristic-based tool extraction
      toolIntent = extractToolIntent(fullResponse, userMessage);
      
      // Ensure company name is preserved in tool args
      if (toolIntent && companyName) {
        if (toolIntent.tool === 'search_company_web' && !toolIntent.args?.query) {
          toolIntent.args = { query: `${companyName} company overview strategy initiatives` };
        }
        if (toolIntent.tool === 'get_company_news' && !toolIntent.args?.domain) {
          toolIntent.args = { domain: companyName };
        }
        if (toolIntent.tool === 'get_account_plan' && !toolIntent.args?.company_id && companyId) {
          toolIntent.args = { company_id: companyId };
        }
        if (toolIntent.tool === 'update_account_plan' && !toolIntent.args?.company_id && companyId) {
          toolIntent.args = { company_id: companyId };
        }
      }
    }
    
    if (toolIntent && toolIntent.tool && toolIntent.args) {
      if (onToolCall) {
        onToolCall(toolIntent.tool, toolIntent.args);
      }

      try {
        const toolResult = await this.callMCPTool(toolIntent.tool, toolIntent.args);
        if (onToolResult) {
          onToolResult(toolIntent.tool, toolResult);
        }

        // Store research results for conflict detection
        if (toolIntent.tool === 'search_company_web' || toolIntent.tool === 'get_company_news') {
          researchResults.push(toolResult as ResearchResult);
        }

        // For company research, gather from multiple sources
        if (toolIntent.tool === 'search_company_web') {
          // Use the extracted company name, not the query
          const searchCompanyName = companyName || toolIntent.args.query?.replace(/company overview strategy initiatives/gi, '').trim() || userMessage;
          
          // Gather additional information from multiple sources
          yield ' Gathering information from multiple sources...';
          
          try {
            // Get company news as additional source
            const newsResult = await this.callMCPTool('get_company_news', {
              domain: searchCompanyName,
            }) as ResearchResult;
            researchResults.push(newsResult);
            
            if (onToolCall) {
              onToolCall('get_company_news', { domain: searchCompanyName });
            }
            if (onToolResult) {
              onToolResult('get_company_news', newsResult);
            }
          } catch (e) {
            // Continue even if news search fails
          }
        }

        // Detect conflicts if we have multiple research results
        let conflictMessage = '';
        let conflictDetection = null;
        if (researchResults.length > 1) {
          conflictDetection = detectConflicts(researchResults);
          if (conflictDetection.hasConflicts) {
            conflictMessage = '\n\n' + conflictDetection.summary;
            yield conflictMessage;
          }
        }

        // Synthesize findings from all sources
        const synthesis = synthesizeFindings(researchResults);
        
        // Continue conversation with synthesized results
        let toolResultSummary = '';
        if (toolIntent.tool === 'search_company_web' || toolIntent.tool === 'get_company_news') {
          toolResultSummary = synthesis;
        } else if (toolResult && typeof toolResult === 'object' && 'company_id' in toolResult) {
          // For account plans, convert to natural language summary
          const plan = toolResult as any;
          const sections: string[] = [];
          if (plan.company_overview) sections.push(`Company Overview: ${plan.company_overview}`);
          if (plan.industry_and_market) sections.push(`Industry and Market: ${plan.industry_and_market}`);
          if (plan.strategic_initiatives) sections.push(`Strategic Initiatives: ${plan.strategic_initiatives}`);
          if (plan.pain_points) sections.push(`Pain Points: ${plan.pain_points}`);
          if (plan.opportunities_for_us) sections.push(`Opportunities: ${plan.opportunities_for_us}`);
          toolResultSummary = sections.join('. ') || `Account plan for ${plan.company_id}`;
        } else {
          toolResultSummary = String(toolResult).substring(0, 1000);
        }

        // Ensure company name is in the follow-up prompt
        const targetCompany = companyName || toolIntent.args?.query?.replace(/company overview strategy initiatives/gi, '').trim() || 'the company';
        
        // Only proceed if we have a valid company name
        if (!targetCompany || targetCompany === 'the company' || targetCompany.toLowerCase().includes('provide') || targetCompany.toLowerCase().includes('information')) {
          yield `I need to know which company you'd like me to research. Could you please provide the company name?`;
          return;
        }
        
        const followUpPrompt = toolIntent.tool === 'get_account_plan'
          ? `Here is the current account plan for ${targetCompany}: ${toolResultSummary}. Please review it and help the user understand or update it in natural language. Make sure you're talking about ${targetCompany} specifically.`
          : `Based on this research from multiple sources about ${targetCompany}: ${toolResultSummary}${conflictMessage ? '. ' + conflictDetection!.summary : ''}, please create a complete account plan for ${targetCompany} in natural language. 

CRITICAL INSTRUCTIONS: 
1. This account plan is for ${targetCompany} - make sure ALL information is about THIS company only
2. Write ONLY in natural, conversational language. DO NOT include:
   - JSON code blocks
   - Structured data formats
   - Code snippets
   - Any text that looks like programming syntax
3. YOU MUST ACTUALLY PROVIDE THE COMPLETE ACCOUNT PLAN NOW - do not say "I'll gather information" or "I'll create a plan". You already have the research data above. Write the full account plan with all sections:
   - Company Overview: Provide a detailed overview of ${targetCompany}
   - Industry and Market: Describe their industry position and market context
   - Strategic Initiatives: List their current strategic priorities
   - Key Stakeholders: Name key people and their roles
   - Pain Points: Identify challenges they face
   - Opportunities for Us: Explain how we can help them
   - Risks and Objections: Note potential concerns
   - Entry Strategy and Next Steps: Recommend an approach
4. Write everything in complete sentences and paragraphs - be comprehensive and detailed
5. The system will automatically extract and save the structured data in the background - you don't need to format it

Start writing the account plan now with all the information you have.`;

        const followUpResult = await chat.sendMessageStream(followUpPrompt);

        for await (const chunk of followUpResult.stream) {
          const chunkText = chunk.text();
          if (chunkText) {
            fullResponse += chunkText;
            yield chunkText;
          }
        }
      } catch (error) {
        console.error('Tool call error:', error);
        const errorText = `I encountered an error while using the ${toolIntent.tool} tool: ${error instanceof Error ? error.message : 'Unknown error'}`;
        const errorResult = await chat.sendMessageStream(errorText);
        
        for await (const chunk of errorResult.stream) {
          const chunkText = chunk.text();
          if (chunkText) {
            fullResponse += chunkText;
            yield chunkText;
          }
        }
      }
    }

    // Check if the response contains account plan data and auto-update
    // Use the extracted company ID from the beginning, or try to extract from response
    // Only save if we have a valid company name (not invalid extractions)
    let finalCompanyId = companyId;
    if (!finalCompanyId && companyName) {
      finalCompanyId = companyName.toLowerCase().replace(/\s+/g, '-');
    } else if (!finalCompanyId) {
      const extractedId = extractCompanyId(userMessage) || extractCompanyId(fullResponse);
      // Only use extracted ID if it's not an invalid extraction (like "provide-me-information-about-it")
      if (extractedId && extractedId !== 'unknown' && !extractedId.includes('provide') && !extractedId.includes('information')) {
        finalCompanyId = extractedId;
      }
    }
    
    // Try to extract structured data from natural language response
    // First try JSON extraction (in case AI still includes it)
    let accountPlanData = null;
    if (finalCompanyId && finalCompanyId !== 'unknown' && !finalCompanyId.includes('provide') && !finalCompanyId.includes('information')) {
      accountPlanData = extractAccountPlan(fullResponse, finalCompanyId);
      
      // If no JSON found, try to extract from natural language
      if (!accountPlanData || Object.keys(accountPlanData).length === 0) {
        accountPlanData = parseNaturalLanguageAccountPlan(fullResponse, finalCompanyId);
      }
      
      if (accountPlanData && Object.keys(accountPlanData).length > 0) {
        try {
          if (onToolCall) {
            onToolCall('update_account_plan', { company_id: finalCompanyId, updates: accountPlanData });
          }

          const updateResult = await this.callMCPTool('update_account_plan', {
            company_id: finalCompanyId,
            updates: accountPlanData,
          });

          if (onToolResult) {
            onToolResult('update_account_plan', updateResult);
          }

          // Silently save - don't add to response text
          console.log(`Account plan saved for ${finalCompanyId}`);
        } catch (error) {
          console.error('Auto-update account plan error:', error);
          // Don't fail the whole response if auto-update fails
        }
      }
    }

    // Clean JSON and tool_code blocks from response before saving to history
    // Also remove markdown formatting (asterisks, bold, italics) and any JSON-like structures
    let cleanedResponse = fullResponse
      .replace(/```json[\s\S]*?```/g, '') // Remove JSON code blocks
      .replace(/```tool_code[\s\S]*?```/g, '') // Remove tool_code blocks
      .replace(/```[\s\S]*?```/g, '') // Remove any other code blocks
      .replace(/\{[\s\S]*?"tool"[\s\S]*?\}/g, '') // Remove tool JSON objects
      // Remove any JSON-like objects (account plan structures)
      .replace(/\{[^{}]*"company_[^{}]*\}[^{}]*\}/g, '') // Remove JSON-like account plan objects
      .replace(/"[^"]*":\s*"[^"]*"/g, '') // Remove key-value pairs that look like JSON
      .replace(/\{[^{}]*\}/g, '') // Remove any remaining simple JSON objects
      // Remove markdown formatting
      .replace(/\*\*/g, '') // Remove bold markdown
      .replace(/\*/g, '') // Remove asterisks (used for bold/italic/bullets)
      .replace(/_/g, '') // Remove underscores (used for italics)
      .replace(/^[\*\-\+]\s+/gm, '') // Remove bullet points
      // Clean up orphaned intro phrases (only if they're on their own line or at the end)
      .replace(/\n\s*Here's the account plan (?:data )?in JSON format:[\s\n]*$/gi, '')
      .replace(/^Here's the account plan (?:data )?in JSON format:[\s\n]*$/gim, '')
      .replace(/Here's the account plan (?:data )?in JSON format:[\s\n]*/gi, '')
      .trim();
    
    // If response is empty after cleaning, add a simple confirmation
    if (!cleanedResponse && finalCompanyId && finalCompanyId !== 'unknown') {
      const displayCompanyName = companyName || finalCompanyId.replace(/-/g, ' ');
      cleanedResponse = `I've created and saved the account plan for ${displayCompanyName}.`;
    } else if (!cleanedResponse) {
      cleanedResponse = fullResponse; // Fallback to original if no cleaning needed
    }

    // Add assistant response to history (with cleaned content)
    this.conversationHistory.push({
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: cleanedResponse,
      timestamp: new Date(),
    });
  }

  // Build conversation context summary for AI to understand user patterns
  private buildConversationContext(): string {
    if (this.conversationHistory.length === 0) {
      return 'This is the start of the conversation. Observe the user\'s first message to understand their communication style.';
    }

    const recentMessages = this.conversationHistory.slice(-5);
    const userMessages = recentMessages.filter(m => m.role === 'user').map(m => m.content);
    
    if (userMessages.length === 0) {
      return 'No user messages yet. Wait for the user to speak.';
    }

    // Analyze conversation patterns for the AI to understand
    const messageLengths = userMessages.map(m => m.length);
    const avgLength = messageLengths.reduce((a, b) => a + b, 0) / messageLengths.length;
    const hasQuestions = userMessages.some(m => m.includes('?'));
    const hasGreetings = userMessages.some(m => /^(hi|hello|hey)$/i.test(m.trim()));
    const hasDirectCommands = userMessages.some(m => 
      /^(research|create|update|show|get|fetch)/i.test(m.trim()) && m.length < 50
    );
    const hasOffTopic = userMessages.some(m => 
      m.length > 100 && !m.toLowerCase().includes('research') && !m.toLowerCase().includes('company')
    );
    const hasInvalidInput = userMessages.some(m => 
      /^[0-9@#$%^&*]+$/.test(m.trim()) || 
      (m.length > 0 && !/[a-zA-Z]/.test(m))
    );

    let context = 'Recent conversation patterns:\n';
    context += `- Average message length: ${Math.round(avgLength)} characters\n`;
    context += `- User asks questions: ${hasQuestions ? 'Yes' : 'No'}\n`;
    context += `- User uses greetings: ${hasGreetings ? 'Yes' : 'No'}\n`;
    context += `- User gives direct commands: ${hasDirectCommands ? 'Yes' : 'No'}\n`;
    context += `- User goes off-topic: ${hasOffTopic ? 'Yes' : 'No'}\n`;
    context += `- User provides invalid inputs: ${hasInvalidInput ? 'Yes' : 'No'}\n`;
    context += `\nRecent user messages (last ${userMessages.length}):\n`;
    userMessages.forEach((msg, idx) => {
      context += `${idx + 1}. "${msg.substring(0, 100)}${msg.length > 100 ? '...' : ''}"\n`;
    });
    
    context += '\nBased on these patterns, adapt your response style naturally. Use your understanding of language and context to determine if the user is confused, efficient, chatty, or providing edge cases.';
    
    return context;
  }

  // Extract company name from user message with improved patterns
  private extractCompanyName(message: string): string | null {
    // Try multiple patterns to extract company name
    const patterns = [
      /(?:for|about|research|search|create.*plan.*for|generate.*plan.*for|info.*about|information.*about)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)/i,
      /(?:company|organization|business|firm|group)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)/i,
      /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)\s+(?:company|organization|business|firm|group|corp|inc)/i,
      /^([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)$/i, // If entire message is just a company name
    ];

    for (const pattern of patterns) {
      const match = message.match(pattern);
      if (match && match[1]) {
        const name = match[1].trim();
        // Filter out common false positives
        if (name.length > 2 && 
            !name.toLowerCase().includes('account') && 
            !name.toLowerCase().includes('plan') &&
            !name.toLowerCase().includes('create') &&
            !name.toLowerCase().includes('generate') &&
            !name.toLowerCase().includes('provide') &&
            !name.toLowerCase().includes('information') &&
            !name.toLowerCase().includes('action')) {
          return name;
        }
      }
    }

    return null;
  }

  // Resolve company name from context when user uses pronouns or references
  private resolveCompanyFromContext(currentMessage: string, conversationHistory: ChatMessage[]): string | null {
    const lowerMessage = currentMessage.toLowerCase();
    
    // Check if user is using pronouns or references
    const hasPronoun = /\b(it|them|that|this|the company|the group)\b/i.test(currentMessage);
    
    if (!hasPronoun) {
      return null;
    }

    // Look through conversation history for mentioned companies
    // Check both user and assistant messages
    const allMessages = conversationHistory.map(m => m.content);
    
    for (let i = allMessages.length - 1; i >= 0; i--) {
      const message = allMessages[i];
      const extracted = this.extractCompanyName(message);
      if (extracted) {
        return extracted;
      }
      
      // Also check for company names in account plans
      const accountPlan = (conversationHistory[i] as any)?.accountPlan;
      if (accountPlan?.company_id) {
        // Convert company_id back to readable name
        const readableName = accountPlan.company_id
          .split('-')
          .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
        return readableName;
      }
    }

    return null;
  }

  clearHistory() {
    this.conversationHistory = [];
  }

  getHistory(): ChatMessage[] {
    return [...this.conversationHistory];
  }
}

export const aiClient = new AIClient();

