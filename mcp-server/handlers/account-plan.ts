import { getAccountPlan, updateAccountPlan, createAccountPlan } from '@/db/account-plans';
import { AccountPlan } from '@/types';

export async function handleGetAccountPlan(args: { company_id: string }): Promise<AccountPlan | null> {
  try {
    const plan = await getAccountPlan(args.company_id);
    return plan;
  } catch (error) {
    console.error('Error in handleGetAccountPlan:', error);
    throw new Error(`Failed to get account plan: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function handleUpdateAccountPlan(args: {
  company_id: string;
  updates: Partial<AccountPlan>;
}): Promise<AccountPlan> {
  try {
    const updatedPlan = await updateAccountPlan(args.company_id, args.updates);
    return updatedPlan;
  } catch (error) {
    console.error('Error in handleUpdateAccountPlan:', error);
    throw new Error(`Failed to update account plan: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

