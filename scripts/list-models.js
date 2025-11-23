/**
 * Script to list available Gemini models
 * Run: node scripts/list-models.js
 */

require('dotenv').config({ path: '.env.local' });
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function listModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey) {
    console.error('GEMINI_API_KEY not found in .env.local');
    process.exit(1);
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  
  try {
    // Try to get available models via API
    console.log('Attempting to list available models...\n');
    
    // Test common model names
    const modelNames = [
      'gemini-1.5-flash',
      'gemini-1.5-flash-latest',
      'gemini-1.5-pro',
      'gemini-1.5-pro-latest',
      'gemini-pro',
      'gemini-2.0-flash-exp',
    ];

    console.log('Testing model availability:\n');
    
    for (const modelName of modelNames) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        // Try a simple test call
        const result = await model.generateContent('test');
        await result.response;
        console.log(`✅ ${modelName} - Available`);
      } catch (error) {
        if (error.message.includes('404') || error.message.includes('not found')) {
          console.log(`❌ ${modelName} - Not found`);
        } else {
          console.log(`⚠️  ${modelName} - Error: ${error.message.substring(0, 50)}...`);
        }
      }
    }
    
    console.log('\n💡 Recommendation: Use the first available model from the list above.');
    console.log('   Set GEMINI_MODEL in .env.local to override the default.');
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

listModels();

