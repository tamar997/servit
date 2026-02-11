import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { mockClient } from './mock-data';

// Any object that implements the subset of SupabaseClient we use
export type AppClient = Pick<SupabaseClient, 'from'> & {
  channel: (name: string) => any;
  removeChannel: (channel: any) => void;
};

const isSupabaseConfigured =
  typeof process !== 'undefined' &&
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_URL !== 'your_supabase_url_here' &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== 'your_supabase_anon_key_here';

let _supabase: SupabaseClient | null = null;

function getRealClient(): SupabaseClient {
  if (!_supabase) {
    _supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }
  return _supabase;
}

export function getSupabase(): AppClient {
  if (isSupabaseConfigured) {
    return getRealClient();
  }
  return mockClient as unknown as AppClient;
}
