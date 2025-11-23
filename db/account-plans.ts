import { MongoClient, Db, Collection } from 'mongodb';
import { AccountPlan } from '@/types';

let client: MongoClient | null = null;
let db: Db | null = null;

// In-memory fallback storage
const inMemoryStorage: Map<string, AccountPlan> = new Map();
let useInMemory = false;

export async function connectDatabase(): Promise<Db | null> {
  if (db) {
    return db;
  }

  // Get database URL and ensure it's in correct format
  let databaseUrl = process.env.DATABASE_URL?.trim() || 'mongodb://localhost:27017/company-research';
  
  // Validate and fix the connection string format
  if (!databaseUrl.startsWith('mongodb://') && !databaseUrl.startsWith('mongodb+srv://')) {
    // If it's just a database name or invalid format, construct proper URL
    if (databaseUrl.includes('://')) {
      // Invalid scheme, use default
      console.warn('Invalid database URL scheme, using default');
      databaseUrl = 'mongodb://localhost:27017/company-research';
    } else {
      // Assume it's a database name and construct URL
      databaseUrl = `mongodb://localhost:27017/${databaseUrl}`;
    }
  }
  
  try {
    client = new MongoClient(databaseUrl);
    await client.connect();
    // Extract database name from URL
    const dbNameMatch = databaseUrl.match(/\/([^/?]+)(?:\?|$)/);
    const dbName = dbNameMatch ? dbNameMatch[1] : 'company-research';
    db = client.db(dbName);
    console.log(`Connected to database: ${dbName}`);
    useInMemory = false;
    return db;
  } catch (error) {
    // Check if it's a connection string parsing error
    if (error instanceof Error && error.message.includes('Invalid scheme')) {
      console.warn('Invalid database URL format. Please check DATABASE_URL in .env.local');
      console.warn('Expected format: mongodb://localhost:27017/company-research');
    }
    console.warn('Database connection failed, using in-memory storage:', error instanceof Error ? error.message : error);
    useInMemory = true;
    return null;
  }
}

export async function getAccountPlanCollection(): Promise<Collection<AccountPlan> | null> {
  const database = await connectDatabase();
  if (!database) {
    return null;
  }
  return database.collection<AccountPlan>('account_plans');
}

export async function getAccountPlan(companyId: string): Promise<AccountPlan | null> {
  try {
    if (useInMemory) {
      return inMemoryStorage.get(companyId) || null;
    }
    const collection = await getAccountPlanCollection();
    if (!collection) {
      return inMemoryStorage.get(companyId) || null;
    }
    const plan = await collection.findOne({ company_id: companyId });
    return plan;
  } catch (error) {
    console.error('Error getting account plan:', error);
    // Fallback to in-memory
    return inMemoryStorage.get(companyId) || null;
  }
}

export async function createAccountPlan(plan: AccountPlan): Promise<AccountPlan> {
  try {
    const now = new Date();
    const newPlan: AccountPlan = {
      ...plan,
      created_at: now,
      updated_at: now,
    };
    
    if (useInMemory) {
      inMemoryStorage.set(plan.company_id, newPlan);
      return newPlan;
    }
    
    const collection = await getAccountPlanCollection();
    if (!collection) {
      inMemoryStorage.set(plan.company_id, newPlan);
      return newPlan;
    }
    await collection.insertOne(newPlan);
    return newPlan;
  } catch (error) {
    console.error('Error creating account plan:', error);
    // Fallback to in-memory
    const now = new Date();
    const newPlan: AccountPlan = {
      ...plan,
      created_at: now,
      updated_at: now,
    };
    inMemoryStorage.set(plan.company_id, newPlan);
    return newPlan;
  }
}

export async function updateAccountPlan(
  companyId: string,
  updates: Partial<AccountPlan>
): Promise<AccountPlan> {
  try {
    const existingPlan = await getAccountPlan(companyId);
    
    if (!existingPlan) {
      // Create new plan if it doesn't exist
      const newPlan: AccountPlan = {
        company_id: companyId,
        ...updates,
        created_at: new Date(),
        updated_at: new Date(),
      };
      
      if (useInMemory) {
        inMemoryStorage.set(companyId, newPlan);
        return newPlan;
      }
      
      const collection = await getAccountPlanCollection();
      if (!collection) {
        inMemoryStorage.set(companyId, newPlan);
        return newPlan;
      }
      await collection.insertOne(newPlan);
      return newPlan;
    }

    // Update existing plan
    const updatedPlan: AccountPlan = {
      ...existingPlan,
      ...updates,
      updated_at: new Date(),
    };
    
    if (useInMemory) {
      inMemoryStorage.set(companyId, updatedPlan);
      return updatedPlan;
    }
    
    const collection = await getAccountPlanCollection();
    if (!collection) {
      inMemoryStorage.set(companyId, updatedPlan);
      return updatedPlan;
    }
    
    await collection.updateOne(
      { company_id: companyId },
      { $set: updatedPlan }
    );
    
    return updatedPlan;
  } catch (error) {
    console.error('Error updating account plan:', error);
    // Fallback to in-memory
    const existingPlan = inMemoryStorage.get(companyId) || {
      company_id: companyId,
      created_at: new Date(),
      updated_at: new Date(),
    };
    const updatedPlan: AccountPlan = {
      ...existingPlan,
      ...updates,
      updated_at: new Date(),
    };
    inMemoryStorage.set(companyId, updatedPlan);
    return updatedPlan;
  }
}

export async function listAccountPlans(): Promise<AccountPlan[]> {
  try {
    if (useInMemory) {
      return Array.from(inMemoryStorage.values()).sort((a, b) => {
        const aTime = a.updated_at?.getTime() || 0;
        const bTime = b.updated_at?.getTime() || 0;
        return bTime - aTime;
      });
    }
    
    const collection = await getAccountPlanCollection();
    if (!collection) {
      return Array.from(inMemoryStorage.values());
    }
    const plans = await collection.find({}).sort({ updated_at: -1 }).toArray();
    return plans;
  } catch (error) {
    console.error('Error listing account plans:', error);
    // Fallback to in-memory
    return Array.from(inMemoryStorage.values());
  }
}

