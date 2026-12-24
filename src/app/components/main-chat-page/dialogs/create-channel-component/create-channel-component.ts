import { Component, Inject, signal } from '@angular/core';
import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { createClient } from '@supabase/supabase-js';
import { environment } from '../../../../../environment/environment_prod';
import { InviteMemberComponent } from '../../dialogs/invite-member-component/invite-member-component';
import { supabaseClient } from '../../../../services/supabase.client';

interface CreateChannelDialogData {
  title: string;
}
@Component({
  selector: 'app-create-channel-component',
  imports: [ReactiveFormsModule],
  templateUrl: './create-channel-component.html',
  styleUrl: './create-channel-component.scss',
})
export class CreateChannelComponent {
 supabase = supabaseClient
  
  constructor(@Inject(DIALOG_DATA) public data: CreateChannelDialogData,@Inject(DialogRef) private readonly dialogRef: DialogRef<CreateChannelComponent>, 
  @Inject(Dialog) private readonly ref: Dialog) {
    
  } 

  channelGroup = new FormGroup({
    channelName: new FormControl(),
    channelDescription: new FormControl(),
  });

  closeDialog() {
    this.dialogRef.close();
  }

  openSecondDialogAndPreSaveData() {
   this.openInviteUserDialog() 
  }

  openInviteUserDialog() {
    if(this.duplicate()) return
    const channelName = this.channelGroup.getRawValue().channelName || '';
    const channelDescription = this.channelGroup.getRawValue().channelDescription || '';

    this.ref.open(InviteMemberComponent, 
      { 
      
      width: '710px',
      minHeight: '279px',
      // maxHeight: 'auto',
      panelClass: 'invite-user-dialog',
      data: {
        title: 'Invite User',
        channelName: channelName,
        channelDescription: channelDescription
      },
    });
  }

  duplicate = signal(false);

  async checkForDuplicates(name: string) {
    const duplicateChannel = await this.supabase
      .from('chat_rooms')
      .select('*')
      .eq('name', name)
      
    if (duplicateChannel.data?.length) {
      this.duplicate.set(true)
    }else{
      this.duplicate.set(false)
    }
  }

  
}
