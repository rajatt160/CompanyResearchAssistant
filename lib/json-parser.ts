/**
 * Utility to extract and parse JSON from AI responses
 */

export interface ExtractedJSON {
  json: any;
  startIndex: number;
  endIndex: number;
}

/**
 * Extracts JSON objects from text, handling markdown code blocks
 */
export function extractJSON(text: string): ExtractedJSON | null {
  // Try to find JSON in markdown code blocks first (more reliable)
  // Match both ```json and ``` code blocks
  const codeBlockRegex = /```(?:json)?\s*(\{[\s\S]*?\})\s*```/;
  const codeBlockMatch = text.match(codeBlockRegex);
  
  if (codeBlockMatch) {
    try {
      // Clean up the JSON string
      let jsonStr = codeBlockMatch[1].trim();
      // Remove any trailing commas before closing braces/brackets
      jsonStr = jsonStr.replace(/,(\s*[}\]])/g, '$1');
      // Try to fix common JSON issues
      jsonStr = jsonStr.replace(/'/g, '"'); // Replace single quotes with double quotes
      const json = JSON.parse(jsonStr);
      return {
        json,
        startIndex: codeBlockMatch.index || 0,
        endIndex: (codeBlockMatch.index || 0) + codeBlockMatch[0].length,
      };
    } catch (e) {
      console.log('Failed to parse JSON from code block:', e);
      // Try to extract just the JSON object without the code block markers
      try {
        const innerJsonMatch = codeBlockMatch[1].match(/(\{[\s\S]*\})/);
        if (innerJsonMatch) {
          let jsonStr = innerJsonMatch[1].trim();
          jsonStr = jsonStr.replace(/,(\s*[}\]])/g, '$1');
          jsonStr = jsonStr.replace(/'/g, '"');
          const json = JSON.parse(jsonStr);
          return {
            json,
            startIndex: codeBlockMatch.index || 0,
            endIndex: (codeBlockMatch.index || 0) + codeBlockMatch[0].length,
          };
        }
      } catch (e2) {
        console.log('Failed to parse inner JSON:', e2);
      }
    }
  }

  // Try to find JSON object with nested structures (improved regex)
  // This handles multi-line JSON better
  const jsonObjectRegex = /(\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})/s;
  const jsonMatch = text.match(jsonObjectRegex);
  
  if (jsonMatch) {
    try {
      let jsonStr = jsonMatch[1].trim();
      // Remove trailing commas
      jsonStr = jsonStr.replace(/,(\s*[}\]])/g, '$1');
      const json = JSON.parse(jsonStr);
      // Only return if it looks like an account plan structure
      if (json.company_id || json.company_overview || json.key_stakeholders || 
          json.pain_points || json.opportunities_for_us || json.strategic_initiatives) {
        return {
          json,
          startIndex: jsonMatch.index || 0,
          endIndex: (jsonMatch.index || 0) + jsonMatch[1].length,
        };
      }
    } catch (e) {
      console.log('Failed to parse JSON object:', e);
    }
  }

  // Try to find JSON array (for key_stakeholders)
  const jsonArrayRegex = /(\[[\s\S]*?\])/;
  const arrayMatch = text.match(jsonArrayRegex);
  
  if (arrayMatch) {
    try {
      let jsonStr = arrayMatch[1].trim();
      jsonStr = jsonStr.replace(/,(\s*[\]])/g, '$1');
      const json = JSON.parse(jsonStr);
      if (Array.isArray(json) && json.length > 0) {
        return {
          json,
          startIndex: arrayMatch.index || 0,
          endIndex: (arrayMatch.index || 0) + arrayMatch[1].length,
        };
      }
    } catch (e) {
      // Ignore
    }
  }

  return null;
}

/**
 * Extracts account plan data from AI response
 */
export function extractAccountPlan(text: string, companyId: string): Partial<any> | null {
  const extracted = extractJSON(text);
  
  if (!extracted) {
    return null;
  }

  const json = extracted.json;
  
  // If it's a full account plan object, use it
  if (json.company_overview || json.key_stakeholders || json.pain_points) {
    // Remove company_id if present (we'll use the one from context)
    const { company_id, ...planData } = json;
    return planData;
  }

  // If it's just key_stakeholders array, wrap it
  if (Array.isArray(json) && json.length > 0 && json[0].name) {
    return { key_stakeholders: json };
  }

  return null;
}

/**
 * Extracts company ID from text
 */
export function extractCompanyId(text: string): string | null {
  // Try to find company name in various patterns
  const patterns = [
    /(?:for|about|research|search|create.*plan.*for)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)/i,
    /company[:\s]+([A-Z][a-zA-Z]+)/,
    /"company_id"\s*:\s*"([^"]+)"/,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      return match[1].toLowerCase().replace(/\s+/g, '-');
    }
  }

  return null;
}

/**
 * Parses natural language account plan text to extract structured data
 * This is a fallback when JSON is not provided
 */
export function parseNaturalLanguageAccountPlan(text: string, companyId: string): Partial<any> | null {
  const planData: any = {};
  
  // Try to extract sections from natural language using patterns
  const patterns: Record<string, RegExp> = {
    company_overview: /(?:company overview|overview|about the company|company background)[:\s]*([^]*?)(?=(?:industry|market|strategic|key stakeholders|pain points|opportunities|risks|entry strategy|$))/i,
    industry_and_market: /(?:industry and market|market position|industry context|market)[:\s]*([^]*?)(?=(?:strategic|key stakeholders|pain points|opportunities|risks|entry strategy|$))/i,
    strategic_initiatives: /(?:strategic initiatives|strategic priorities|initiatives|priorities)[:\s]*([^]*?)(?=(?:key stakeholders|pain points|opportunities|risks|entry strategy|$))/i,
    key_stakeholders: /(?:key stakeholders|stakeholders|key people|leadership|executives)[:\s]*([^]*?)(?=(?:pain points|opportunities|risks|entry strategy|$))/i,
    pain_points: /(?:pain points|challenges|problems|issues)[:\s]*([^]*?)(?=(?:opportunities|risks|entry strategy|$))/i,
    opportunities_for_us: /(?:opportunities for us|opportunities|how we can help|value proposition)[:\s]*([^]*?)(?=(?:risks|entry strategy|$))/i,
    risks_and_objections: /(?:risks and objections|risks|objections|concerns)[:\s]*([^]*?)(?=(?:entry strategy|next steps|$))/i,
    entry_strategy_and_next_steps: /(?:entry strategy|next steps|recommended approach|strategy)[:\s]*([^]*?)$/i,
  };

  let foundAny = false;
  for (const [key, pattern] of Object.entries(patterns)) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const content = match[1].trim();
      if (content.length > 10) { // Only include if substantial content
        if (key === 'key_stakeholders') {
          // Try to parse stakeholders from natural language
          const stakeholders = parseStakeholdersFromText(content);
          if (stakeholders.length > 0) {
            planData.key_stakeholders = stakeholders;
            foundAny = true;
          }
        } else {
          planData[key] = content;
          foundAny = true;
        }
      }
    }
  }

  return foundAny ? planData : null;
}

/**
 * Parses stakeholders from natural language text
 */
function parseStakeholdersFromText(text: string): Array<{name: string, role: string, department?: string, influence?: string}> {
  const stakeholders: Array<{name: string, role: string, department?: string, influence?: string}> = [];
  
  // Pattern: "Name (Role)" or "Name - Role" or "Name, Role"
  const patterns = [
    /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)+)\s*[\(-]\s*([^\)]+?)\)?/g,
    /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)+),\s*([^,\.]+?)(?:\.|$)/g,
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const name = match[1].trim();
      const role = match[2].trim();
      if (name && role && name.length > 2 && role.length > 2) {
        stakeholders.push({ name, role });
      }
    }
  }

  return stakeholders;
}
