
import { Injectable, signal, OnInit } from '@angular/core';
import { User, Channel } from '../../interfaces/interfaces';
import { createClient, RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { environment } from '../../../../src/environment/environment_prod';
import { EmojiPickerComponent } from '../../components/main-chat-page/dialogs/emoji-picker-component/emoji-picker-component';
import { supabaseClient } from '../supabase.client';

@Injectable({
  providedIn: 'root',
})
export class UserReactionService {

  supabase = supabaseClient
  // subabase = createClient(environment.supabaseUrl, environment.supabasePublishKey)
  constructor() { 

  }

  async getReactions(){
    const { data, error } = await this.supabase
    .from('message_reactions')
    .select('*')
    .order('created_at', { ascending: true })
    if(!data || error) return
    return data
  }

// emojis werden eventuell nicht richtig in supabase gepushed!!!==================
  async pushReactions(emoji: string, message_uuid: string){
    const { data, error } = await this.supabase
    .from('message_reactions')
    .insert({
      message_id: message_uuid,
       emoji
    })
    if(!data || error) {
      // console.log('Reaction pushed to supabase')
    }
  }
}

