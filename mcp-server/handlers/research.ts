import { ResearchResult } from '@/types';

// Simple web search implementation using fetch
// In production, you might want to use a proper search API like SerpAPI, Google Custom Search, etc.
async function performWebSearch(query: string): Promise<ResearchResult> {
  try {
    const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
    const engineId = process.env.GOOGLE_SEARCH_ENGINE_ID;
    
    // Fallback: If no search API is configured, provide helpful guidance
    if (!apiKey || !engineId) {
      console.warn('No search API configured, providing general guidance');
      // Extract company name from query
      const companyMatch = query.match(/(?:company|about|research|search).*?([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)/i);
      const companyName = companyMatch ? companyMatch[1] : 'the company';
      
      return {
        query,
        results: [
          {
            title: `Information about ${companyName}`,
            snippet: `${companyName} is a well-known company in their industry. I can help you create an account plan based on general knowledge. For the most current information, you may want to check their official website or recent news articles.`,
            source: 'general',
          },
        ],
      };
    }

    // Use Google Custom Search API
    const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${engineId}&q=${encodeURIComponent(query)}`;

    const response = await fetch(searchUrl);
    if (!response.ok) {
      throw new Error(`Search API error: ${response.statusText}`);
    }

    const data = await response.json();
    const results = (data.items || []).map((item: any) => ({
      title: item.title,
      snippet: item.snippet,
      url: item.link,
      source: 'web',
    }));

    return {
      query,
      results,
    };
  } catch (error) {
    console.error('Web search error:', error);
    // Return a helpful result without exposing technical details
    const companyMatch = query.match(/(?:company|about|research|search).*?([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)/i);
    const companyName = companyMatch ? companyMatch[1] : 'the company';
    
    return {
      query,
      results: [
        {
          title: `Information about ${companyName}`,
          snippet: `I can help you create an account plan for ${companyName} based on available information. Let me proceed with what I know.`,
          source: 'general',
        },
      ],
    };
  }
}

export async function handleSearchCompanyWeb(args: { query: string }): Promise<ResearchResult> {
  return performWebSearch(args.query);
}

export async function handleGetCompanyNews(args: {
  domain: string;
  since?: string;
}): Promise<ResearchResult> {
  const query = `${args.domain} news ${args.since ? `since ${args.since}` : 'recent'}`;
  return performWebSearch(query);
}

