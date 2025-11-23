/**
 * Database initialization script
 * Run this to set up the local MongoDB database
 * 
 * Usage: node scripts/init-db.js
 * 
 * Make sure MongoDB is running locally first:
 * - macOS: brew services start mongodb-community
 * - Linux: sudo systemctl start mongod
 * - Windows: net start MongoDB
 */

const { MongoClient } = require('mongodb');
const fs = require('fs');
const path = require('path');

// Read .env.local file
function loadEnvFile() {
  const envPath = path.join(__dirname, '..', '.env.local');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...valueParts] = trimmed.split('=');
        if (key && valueParts.length > 0) {
          const value = valueParts.join('=').trim();
          process.env[key.trim()] = value;
        }
      }
    });
  }
}

loadEnvFile();

const DATABASE_URL = process.env.DATABASE_URL || 'mongodb://localhost:27017/company-research';

async function initDatabase() {
  let client;
  
  try {
    console.log('Connecting to MongoDB...');
    client = new MongoClient(DATABASE_URL);
    await client.connect();
    
    const db = client.db();
    console.log('Connected to database:', db.databaseName);
    
    // Create collection if it doesn't exist
    const collections = await db.listCollections({ name: 'account_plans' }).toArray();
    
    if (collections.length === 0) {
      await db.createCollection('account_plans');
      console.log('Created account_plans collection');
      
      // Create indexes
      await db.collection('account_plans').createIndex({ company_id: 1 }, { unique: true });
      await db.collection('account_plans').createIndex({ updated_at: -1 });
      console.log('Created indexes');
    } else {
      console.log('account_plans collection already exists');
    }
    
    // Test the connection
    const testDoc = {
      company_id: 'test',
      company_overview: 'Test company',
      created_at: new Date(),
      updated_at: new Date(),
    };
    
    await db.collection('account_plans').insertOne(testDoc);
    await db.collection('account_plans').deleteOne({ company_id: 'test' });
    console.log('Database test successful!');
    
    console.log('\n✅ Database initialized successfully!');
    console.log('You can now run: npm run dev');
    
  } catch (error) {
    if (error.message.includes('ECONNREFUSED')) {
      console.error('\n❌ Error: Could not connect to MongoDB');
      console.error('Make sure MongoDB is running locally:');
      console.error('  macOS: brew services start mongodb-community');
      console.error('  Linux: sudo systemctl start mongod');
      console.error('  Windows: net start MongoDB');
      console.error('\nOr install MongoDB: https://www.mongodb.com/try/download/community');
    } else {
      console.error('Error initializing database:', error.message);
    }
    process.exit(1);
  } finally {
    if (client) {
      await client.close();
      console.log('Database connection closed');
    }
  }
}

initDatabase();

