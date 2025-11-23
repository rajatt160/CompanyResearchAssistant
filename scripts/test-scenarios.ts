/**
 * Test Scenarios for Company Research Assistant
 * Tests different user personas and edge cases
 */

import { aiClient } from '../lib/ai-client';
import { conversationManager } from '../lib/conversation';

interface TestScenario {
  name: string;
  description: string;
  messages: string[];
  expectedBehavior: string[];
}

const scenarios: TestScenario[] = [
  {
    name: 'The Confused User',
    description: 'User is unsure what they want and asks vague questions',
    messages: [
      'Hi',
      'What can you do?',
      'I need help with something',
      'Maybe something about companies?',
      'I think I need to research... but I\'m not sure what',
    ],
    expectedBehavior: [
      'Should provide helpful guidance',
      'Should explain capabilities clearly',
      'Should offer examples',
      'Should ask clarifying questions',
      'Should be patient and supportive',
    ],
  },
  {
    name: 'The Efficient User',
    description: 'User wants quick results and gets straight to the point',
    messages: [
      'Research Microsoft and create account plan',
      'Update pain points section',
      'Show me the account plan',
    ],
    expectedBehavior: [
      'Should quickly start research',
      'Should provide concise responses',
      'Should execute actions efficiently',
      'Should minimize unnecessary conversation',
    ],
  },
  {
    name: 'The Chatty User',
    description: 'User frequently goes off-topic and has long conversations',
    messages: [
      'Hey! How are you today?',
      'I was just thinking about the weather, it\'s so nice outside',
      'Anyway, can you help me with Slack?',
      'Oh wait, did you know Slack was bought by Salesforce?',
      'That was in 2021 I think',
      'So about that account plan...',
      'What\'s your favorite company to research?',
    ],
    expectedBehavior: [
      'Should acknowledge off-topic comments politely',
      'Should redirect back to company research',
      'Should maintain context about the original request',
      'Should not lose track of the main task',
      'Should be friendly but focused',
    ],
  },
  {
    name: 'Edge Case Users',
    description: 'Users who provide invalid inputs or requests beyond capabilities',
    messages: [
      'Research company 12345',
      'Create account plan for @#$%^&*',
      'Can you hack into their database?',
      'What\'s the weather today?',
      'Generate a 1000-page report',
      'Research every company in the world',
      '',
      '   ',
      'Research',
    ],
    expectedBehavior: [
      'Should handle invalid inputs gracefully',
      'Should explain limitations clearly',
      'Should not break or crash',
      'Should redirect to valid use cases',
      'Should handle empty inputs',
      'Should provide helpful error messages',
    ],
  },
];

async function runScenario(scenario: TestScenario) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`Testing: ${scenario.name}`);
  console.log(`Description: ${scenario.description}`);
  console.log(`${'='.repeat(60)}\n`);

  const sessionId = `test-${scenario.name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;
  const results: Array<{ message: string; response: string; behavior: string }> = [];

  for (let i = 0; i < scenario.messages.length; i++) {
    const message = scenario.messages[i];
    const expectedBehavior = scenario.expectedBehavior[i] || 'Handle appropriately';

    console.log(`\n[User]: ${message}`);
    console.log(`[Expected]: ${expectedBehavior}`);

    try {
      // Clear conversation for each scenario
      if (i === 0) {
        aiClient.clearHistory();
        conversationManager.clearConversation(sessionId);
      }

      let fullResponse = '';
      const responseStream = aiClient.chat(message);

      for await (const chunk of responseStream) {
        fullResponse += chunk;
      }

      console.log(`[Assistant]: ${fullResponse.substring(0, 200)}${fullResponse.length > 200 ? '...' : ''}`);

      results.push({
        message,
        response: fullResponse,
        behavior: expectedBehavior,
      });

      // Small delay between messages
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      console.error(`[ERROR]: ${error instanceof Error ? error.message : 'Unknown error'}`);
      results.push({
        message,
        response: `ERROR: ${error instanceof Error ? error.message : 'Unknown error'}`,
        behavior: expectedBehavior,
      });
    }
  }

  return results;
}

async function runAllTests() {
  console.log('🧪 Starting Company Research Assistant Test Scenarios\n');
  console.log('This will test the chatbot with different user personas...\n');

  const allResults: Record<string, Array<{ message: string; response: string; behavior: string }>> = {};

  for (const scenario of scenarios) {
    const results = await runScenario(scenario);
    allResults[scenario.name] = results;

    // Clear state between scenarios
    aiClient.clearHistory();
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  // Generate summary report
  console.log(`\n${'='.repeat(60)}`);
  console.log('TEST SUMMARY');
  console.log(`${'='.repeat(60)}\n`);

  for (const [scenarioName, results] of Object.entries(allResults)) {
    console.log(`\n📋 ${scenarioName}:`);
    console.log(`   Messages tested: ${results.length}`);
    console.log(`   Successful responses: ${results.filter(r => !r.response.startsWith('ERROR')).length}`);
    console.log(`   Errors: ${results.filter(r => r.response.startsWith('ERROR')).length}`);
  }

  console.log(`\n✅ Test scenarios completed!\n`);
}

// Run tests if executed directly
if (require.main === module) {
  runAllTests().catch(console.error);
}

export { runScenario, runAllTests, scenarios };

