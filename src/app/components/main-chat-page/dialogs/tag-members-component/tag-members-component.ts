import { Component } from '@angular/core';
import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Inject } from '@angular/core';
import { signal, Signal } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import { createClient } from '@supabase/supabase-js';
import { environment } from './../../../../../environment/environment_prod';
import { computed } from '@angular/core';
import { UserService } from '../../../../services/user-service/user-service';
import { supabaseClient } from '../../../../services/supabase.client';

import { I } from '@angular/cdk/keycodes';
import { Channel } from '../../../../interfaces/interfaces';

interface ProfileMember {
  username: string;
  avatar_url: string | null;
  uuid: string;
}

interface MemberOverviewDialogData {
  title: string;
  channel: Channel | null;
  inputValue: string
  members: ProfileMember[]
  allchannel: Channel[]
  symbol: string
}



@Component({
  selector: 'app-tag-members-component',
  imports: [],
  templateUrl: './tag-members-component.html',
  styleUrl: './tag-members-component.scss',
})
export class TagMembersComponent {
supabase = supabaseClient
memberWithAvatar = signal<ProfileMember[]>([])
// allMembers = signal<ProfileMember[]>([])
allchannels = signal<Channel[]>([])
inputValue = signal('');
// filteredMembers = signal<ProfileMember[]>([])
  constructor(@Inject(DIALOG_DATA) public channelData: MemberOverviewDialogData, @Inject(DialogRef) public dialogRef: DialogRef<TagMembersComponent>) {
    this.memberWithAvatar.set(channelData.members)
    // this.allMembers.set(channelData.members)
    // console.log('Data from direct message', this.channelData.symbol)
    this.checkSymbol()
  } 

  checkSymbol() {
    // debugger
    if(this.channelData.symbol === '#') {
      this.setChannels()
      // console.log('channels are setted')
    }
  }

    filteredChannels: Signal<Channel[]> = computed<Channel[]>(() => {
      const search = this.inputValue().toLowerCase().trim();
      // console.log('channel for Filtering', search);
      const channels = this.allchannels();
      
      if (!search) {
        return channels;
      }
  
      return channels.filter((channel: Channel) =>
        channel.name.toLowerCase().includes(search)
      )
    })

    filteredMembers: Signal<ProfileMember[]> = computed(() => {
      const search = this.inputValue().toLowerCase().trim();
      if(search !== null){
        // console.log('search is not null', search)
      }
    const members = this.memberWithAvatar();
    // console.log('allMembers =====================', this.memberWithAvatar());

    if (!search) {
      return members;
    }

    return members.filter(member =>
      member.username.toLowerCase().includes(search)
    )
  });

  setChannels() {
    if(!this.channelData.allchannel) return
    this.allchannels.set(this.channelData.allchannel)
    // console.log('channels are setted 445')
  }

  closeDialog() {
    this.dialogRef.close();
  }
  
  updateInputValue(value: string): void {
    this.inputValue.set(value);
  }

  memberOrChannelFromDialogToInput(memberOrChannel: string) {
    let input = document.getElementById('messageInput') as HTMLTextAreaElement;
    let inputNeutral = document.getElementById('neutralInput') as HTMLTextAreaElement;
    if (!input && !inputNeutral) return

    if(input.value.length > 0) {
      if(this.channelData.symbol === '@') {
        input.value += `${memberOrChannel}`
      }else if(this.channelData.symbol === '#') {
        input.value = `${memberOrChannel}`
      }
      
    }
    if(inputNeutral.value.length > 0) {
      if(this.channelData.symbol === '@') {
        inputNeutral.value += `${memberOrChannel}`
      }else if(this.channelData.symbol === '#') {
        inputNeutral.value = `#${memberOrChannel}`
      }
    }
    this.closeDialog()
  }

}
