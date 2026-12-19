import { Injectable } from '@angular/core';
// import { createClient } from '@supabase/supabase-js';
// import { environment } from '../../../environment/environment_prod';
import { supabaseClient } from '../supabase.client';

@Injectable({
  providedIn: 'root',
})
export class EditMessageService {
  supabase = supabaseClient
  // supabase = createClient(environment.supabaseUrl, environment.supabasePublishKey)
  constructor() {

  }

  async pushEditedMessage(messageId: string, newContent: string) {
    const { data, error } = await this.supabase
      .from('messages')
      .update({ content: newContent })
      .eq('uuid', messageId);

    if (error) {
      // console.error('Error updating message:', error);
    } else {
      // console.log('Message updated successfully:', data);
    }
  }
}
