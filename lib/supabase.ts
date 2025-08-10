import { createClient } from "@supabase/supabase-js"

// Create a single Supabase client for interacting with your database
// This client is for server-side operations where RLS is handled by policies
// It should use the SUPABASE_SERVICE_ROLE_KEY to bypass RLS for admin actions.
export const supabaseAdmin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

// This client is for client-side operations.
// For client-side, you might want to use the Supabase JS client with user authentication
// but for this example, we'll rely on server actions for most data interactions.
// If you were to use client-side Supabase, you'd typically initialize it without the admin key
// and rely on the user's session for RLS.
