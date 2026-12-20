
import { createClient } from '@supabase/supabase-js'
import { environment } from '../../environment/environment';


export const supabaseClient = createClient(
  environment.supabaseUrl,
  environment.supabasePublishKey,
  {
    auth: {
      flowType: 'pkce',
      detectSessionInUrl: true,
    },
  }
);