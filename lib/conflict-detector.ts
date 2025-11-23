/**
 * Utility to detect conflicting information from multiple research sources
 */

import { ResearchResult, ConflictInfo } from '@/types';

export interface ConflictDetectionResult {
  hasConflicts: boolean;
  conflicts: ConflictInfo[];
  summary: string;
}

/**
 * Detects conflicts in research results by comparing information across sources
 */
export function detectConflicts(results: ResearchResult[]): ConflictDetectionResult {
  const conflicts: ConflictInfo[] = [];
  
  // Extract key information from all results
  const allSnippets = results.flatMap(r => r.results.map(res => ({
    text: res.snippet,
    source: res.source || 'unknown',
    title: res.title,
  })));

  // Patterns to detect common conflicting information
  const patterns = {
    revenue: /(?:revenue|annual revenue|sales)[:\s]*\$?([\d,\.]+)\s*(?:billion|million|B|M|USD)?/gi,
    employees: /(?:employees|workforce|staff)[:\s]*([\d,]+)/gi,
    ceo: /(?:CEO|chief executive officer|chief executive)[:\s]*([A-Z][a-zA-Z]+\s+[A-Z][a-zA-Z]+)/g,
    founded: /(?:founded|established|founded in)[:\s]*(\d{4})/gi,
    headquarters: /(?:headquarters|HQ|based in|located in)[:\s]*([A-Z][a-zA-Z\s,]+)/g,
  };

  // Check each pattern for conflicts
  for (const [field, pattern] of Object.entries(patterns)) {
    const foundValues: Map<string, Set<string>> = new Map();
    
    allSnippets.forEach(({ text, source }) => {
      const matches = [...text.matchAll(pattern)];
      matches.forEach(match => {
        const value = match[1]?.trim();
        if (value) {
          if (!foundValues.has(value)) {
            foundValues.set(value, new Set());
          }
          foundValues.get(value)!.add(source);
        }
      });
    });

    // If we found multiple different values, it's a conflict
    if (foundValues.size > 1) {
      const values = Array.from(foundValues.keys());
      const sources = Array.from(new Set(Array.from(foundValues.values()).flatMap(s => Array.from(s))));
      
      conflicts.push({
        field,
        values,
        sources,
      });
    }
  }

  // Generate summary
  let summary = '';
  if (conflicts.length > 0) {
    summary = `I found conflicting information about ${conflicts.length} ${conflicts.length === 1 ? 'area' : 'areas'}: `;
    summary += conflicts.map(c => c.field.replace('_', ' ')).join(', ');
    summary += '. Would you like me to dig deeper to find the most accurate information?';
  }

  return {
    hasConflicts: conflicts.length > 0,
    conflicts,
    summary,
  };
}

/**
 * Synthesizes findings from multiple research sources
 */
export function synthesizeFindings(results: ResearchResult[]): string {
  if (results.length === 0) {
    return 'No research results available.';
  }

  const allResults = results.flatMap(r => r.results);
  
  // Group by source
  const bySource: Record<string, typeof allResults> = {};
  allResults.forEach(result => {
    const source = result.source || 'unknown';
    if (!bySource[source]) {
      bySource[source] = [];
    }
    bySource[source].push(result);
  });

  // Create summary
  let summary = `I gathered information from ${Object.keys(bySource).length} source${Object.keys(bySource).length === 1 ? '' : 's'}: `;
  summary += Object.keys(bySource).join(', ');
  summary += '. ';

  // Add key findings (top 5 most relevant)
  const keyFindings = allResults
    .slice(0, 5)
    .map(r => r.snippet)
    .join(' ');

  return summary + keyFindings.substring(0, 500) + (keyFindings.length > 500 ? '...' : '');
}

