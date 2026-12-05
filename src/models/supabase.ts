import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env';

// Clave publishable: es pública por diseño. La protección real está en RLS y en las funciones SQL.
export const supabase = createClient(env.supabaseUrl, env.supabaseKey);
