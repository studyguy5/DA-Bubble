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


  async deleteMessage(messageId: string) {
    const { data, error } = await this.supabase
      .from('messages')
      .delete()
      .eq('uuid', messageId)
      .select('uuid, chat_room_id, author_id, content, created_at, parent_message_id')
      .single();
    if (error) {
      console.error('Error deleting message:', error);
    } else {
      // console.log('Message deleted successfully:', data);
    }
  }
}
