import { createClient } from '@supabase/supabase-js';
import { Database } from './database.types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Credenciais do Supabase não encontradas. Verifique as variáveis de ambiente.');
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: localStorage,
    storageKey: 'supabase.auth.token',
    flowType: 'pkce'
  }
});

// Set up auth state change listener
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT' || event === 'USER_DELETED') {
    // Clear any application cache/storage if needed
    localStorage.removeItem('supabase.auth.token');
    console.log('Usuário desconectado');
  } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
    // Store the new session
    if (session) {
      localStorage.setItem('supabase.auth.token', JSON.stringify(session));
    }
    console.log('Usuário conectado ou token atualizado');
  }
});

// Handle token refresh errors
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'TOKEN_REFRESHED' && !session) {
    // If token refresh fails, sign out the user
    supabase.auth.signOut().catch(console.error);
  }
});