import type { createClient } from '@/lib/supabase/server'

type SupabaseClient = Awaited<ReturnType<typeof createClient>>

export type QueryResult = {
  data: unknown
  error: { message: string } | null
}

export interface DynamicQuery extends PromiseLike<QueryResult> {
  select(columns?: string): DynamicQuery
  eq(column: string, value: unknown): DynamicQuery
  in(column: string, values: unknown[]): DynamicQuery
  order(column: string, options?: { ascending?: boolean }): DynamicQuery
  limit(count: number): DynamicQuery
  maybeSingle(): Promise<QueryResult>
  single(): Promise<QueryResult>
  insert(values: unknown): DynamicQuery
  upsert(values: unknown, options?: { onConflict?: string }): DynamicQuery
  update(values: unknown): DynamicQuery
}

export type DynamicSupabase = {
  from(table: string): DynamicQuery
  rpc(functionName: string, args?: Record<string, unknown>): PromiseLike<QueryResult>
}

export function dynamicSupabase(client: SupabaseClient): DynamicSupabase {
  const supabase = client as unknown as {
    from: (table: string) => DynamicQuery
    rpc: (functionName: string, args?: Record<string, unknown>) => PromiseLike<QueryResult>
  }
  return {
    from: (table) => supabase.from(table),
    rpc: (functionName, args) => supabase.rpc(functionName, args),
  }
}

export function throwOnError(error: QueryResult['error']): void {
  if (error) throw new Error(error.message)
}