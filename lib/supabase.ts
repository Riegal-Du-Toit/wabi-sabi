import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | undefined

// Chat is optional: importing a route must not require runtime credentials.
export function getSupabase(): SupabaseClient {
  if (client) return client
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables')
  }
  client = createClient(supabaseUrl, supabaseAnonKey)
  return client
}

// Types for our chat system
export interface Message {
  id: string
  conversation_id: string
  sender_id: string
  text: string
  type: 'user' | 'ai'
  created_at: string
}

export interface Conversation {
  id: string
  business_id: string
  created_at: string
}
