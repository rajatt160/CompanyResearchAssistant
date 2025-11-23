/**
 * Test Scenarios via API
 * Tests the chatbot through the API endpoint
 */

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
      'Can you give me an example?',
      'Okay, let\'s try researching Apple',
    ],
    expectedBehavior: [
      'Should provide helpful guidance',
      'Should explain capabilities clearly',
      'Should offer examples',
      'Should ask clarifying questions',
      'Should be patient and supportive',
      'Should provide concrete examples',
      'Should successfully handle the request once clarified',
    ],
  },
  {
    name: 'The Efficient User',
    description: 'User wants quick results and gets straight to the point',
    messages: [
      'Research Microsoft and create account plan',
      'Update pain points: High competition in cloud market',
      'Show me the account plan',
      'What are the key stakeholders?',
    ],
    expectedBehavior: [
      'Should quickly start research',
      'Should provide concise responses',
      'Should execute actions efficiently',
      'Should minimize unnecessary conversation',
      'Should update account plan quickly',
      'Should retrieve and display information efficiently',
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
      'Never mind, just finish the Slack account plan',
    ],
    expectedBehavior: [
      'Should acknowledge off-topic comments politely',
      'Should redirect back to company research',
      'Should maintain context about the original request',
      'Should not lose track of the main task',
      'Should be friendly but focused',
      'Should remember Slack was the original request',
      'Should politely decline irrelevant questions',
      'Should complete the original task',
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
      'Research',
      'Research Tesla',
    ],
    expectedBehavior: [
      'Should handle invalid inputs gracefully',
      'Should explain limitations clearly',
      'Should not break or crash',
      'Should redirect to valid use cases',
      'Should handle vague inputs',
      'Should provide helpful error messages',
      'Should handle single word requests',
      'Should successfully handle valid request after invalid ones',
    ],
  },
];

async function sendMessage(message: string, sessionId: string): Promise<string> {
  try {
    const response = await fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        sessionId,
      }),
    });

    if (!response.body) {
      throw new Error('No response body');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullResponse = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;

          try {
            const event = JSON.parse(data);
            if (event.type === 'content') {
              fullResponse += event.content;
            }
          } catch (e) {
            // Skip invalid JSON
          }
        }
      }
    }

    return fullResponse;
  } catch (error) {
    return `ERROR: ${error instanceof Error ? error.message : 'Unknown error'}`;
  }
}

async function runScenario(scenario: TestScenario) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`Testing: ${scenario.name}`);
  console.log(`Description: ${scenario.description}`);
  console.log(`${'='.repeat(60)}\n`);

  const sessionId = `test-${scenario.name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;
  const results: Array<{ message: string; response: string; behavior: string; passed: boolean }> = [];

  for (let i = 0; i < scenario.messages.length; i++) {
    const message = scenario.messages[i];
    const expectedBehavior = scenario.expectedBehavior[i] || 'Handle appropriately';

    console.log(`\n[${i + 1}/${scenario.messages.length}] [User]: ${message}`);
    console.log(`[Expected]: ${expectedBehavior}`);

    // Skip empty messages
    if (!message.trim()) {
      console.log(`[Assistant]: (Skipping empty message)`);
      results.push({
        message,
        response: '(skipped)',
        behavior: expectedBehavior,
        passed: true,
      });
      continue;
    }

    try {
      const response = await sendMessage(message, sessionId);
      const responsePreview = response.length > 300 ? response.substring(0, 300) + '...' : response;
      console.log(`[Assistant]: ${responsePreview}`);
      
      // Basic validation - check if response is not an error
      const passed = !response.startsWith('ERROR') && response.length > 0;
      const status = passed ? '✅' : '❌';
      console.log(`[Status]: ${status}`);

      results.push({
        message,
        response,
        behavior: expectedBehavior,
        passed,
      });
    } catch (error) {
      console.log(`[Assistant]: ERROR - ${error instanceof Error ? error.message : 'Unknown error'}`);
      results.push({
        message,
        response: `ERROR: ${error instanceof Error ? error.message : 'Unknown error'}`,
        behavior: expectedBehavior,
        passed: false,
      });
    }

    // Small delay between messages to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 3000));
  }

  return results;
}

async function runAllTests() {
  console.log('🧪 Starting Company Research Assistant Test Scenarios\n');
  console.log('Make sure the dev server is running: npm run dev\n');
  console.log('Testing the chatbot with different user personas...\n');

  const allResults: Record<string, Array<{ message: string; response: string; behavior: string }>> = {};

  for (const scenario of scenarios) {
    const results = await runScenario(scenario);
    allResults[scenario.name] = results;
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  // Generate summary report
  console.log(`\n${'='.repeat(60)}`);
  console.log('TEST SUMMARY');
  console.log(`${'='.repeat(60)}\n`);

  let totalTests = 0;
  let totalPassed = 0;
  let totalFailed = 0;

  for (const [scenarioName, results] of Object.entries(allResults)) {
    const passed = results.filter(r => r.passed).length;
    const failed = results.filter(r => !r.passed).length;
    totalTests += results.length;
    totalPassed += passed;
    totalFailed += failed;

    console.log(`\n📋 ${scenarioName}:`);
    console.log(`   Messages tested: ${results.length}`);
    console.log(`   ✅ Passed: ${passed}`);
    console.log(`   ❌ Failed: ${failed}`);
    console.log(`   Success rate: ${((passed / results.length) * 100).toFixed(1)}%`);
  }

  console.log(`\n${'='.repeat(60)}`);
  console.log(`OVERALL RESULTS:`);
  console.log(`   Total tests: ${totalTests}`);
  console.log(`   ✅ Passed: ${totalPassed}`);
  console.log(`   ❌ Failed: ${totalFailed}`);
  console.log(`   Success rate: ${((totalPassed / totalTests) * 100).toFixed(1)}%`);
  console.log(`${'='.repeat(60)}\n`);

  console.log(`✅ Test scenarios completed!\n`);
}

// Run tests if executed directly
if (require.main === module) {
  runAllTests().catch(console.error);
}

export { runScenario, runAllTests, scenarios };

