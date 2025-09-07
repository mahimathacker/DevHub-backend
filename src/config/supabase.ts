import { createClient } from '@supabase/supabase-js';
import { Request, Response } from 'express';

interface SupabaseConfig {
  req: Request;
  res: Response;
}

export const createSupabaseClient = ({ req, res }: SupabaseConfig) => {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase configuration');
  }

  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}; 