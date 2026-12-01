import { supabase } from './supabase';

/** Calls an admin RPC and pages through results (PostgREST caps responses at 1000 rows). */
export async function fetchAllRpc<T>(fn: string, args?: Record<string, unknown>): Promise<T[]> {
  const size = 1000;
  const out: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await supabase.rpc(fn, args).range(from, from + size - 1);
    if (error) throw new Error(error.message);
    const rows = (data as T[]) ?? [];
    out.push(...rows);
    if (rows.length < size) break;
  }
  return out;
}
