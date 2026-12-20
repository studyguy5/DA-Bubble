import { Component, Inject, signal } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { createClient } from '@supabase/supabase-js';
import { environment } from '../../../../../environment/environment_prod';
import { UserService } from '../../../../services/user-service/user-service';
import { Dialog } from '@angular/cdk/dialog';
import { ChannelMember, Members, User } from '../../../../interfaces/interfaces';
import { supabaseClient } from '../../../../services/supabase.client';

interface InviteMemberDialogData {
  title: string;
  channelName: string;
  channelDescription: string;
}
@Component({
  selector: 'app-invite-member-component',
  imports: [],
  templateUrl: './invite-member-component.html',
  styleUrl: './invite-member-component.scss',
})
export class InviteMemberComponent {
  supabase = supabaseClient
  data: InviteMemberDialogData;
  active = false;
  inputActive = true;
  isSelected = false
  constructor(
    private dialogRef: DialogRef<any>,
    private dialog: Dialog,
    @Inject(DIALOG_DATA) private DIALOG_DATA: InviteMemberDialogData,
    @Inject(UserService) private userService: UserService
  ) {
    this.data = DIALOG_DATA;
  }

  open = signal(false)
  selected = false
  searchInput: HTMLInputElement | null = null;
  filteredUsers: User[] = [];
  closeDialog() {
    this.dialogRef.close();
  }

  selectOption(event: Event) {
    if ((event.target as HTMLInputElement).value === 'specificMembers') {
      this.active = true;
      this.open.set(true);
      this.selected = true
      this.inputActive = true;
    } else {
      this.inputActive = false;
      this.active = false;
      this.open.set(false);
      this.selected = true
    }
  }

  feedback:any
  createChannelAndInviteMembers() {
    let options = document.querySelectorAll('.inviteMemberOptions  input[type="radio"]:checked') as NodeListOf<HTMLInputElement>;
    if (options.length === 0) {
      // console.log('No option selected');
      return;
    }
    if (options[0].value === 'welcomeChannel') {
      this.pushDataIntoSupabase();
      this.feedback = true
      setTimeout(() => {
        this.feedback = false;
      }, 2000);
    } else if (options[0].value === 'specificMembers') {
      // Handle specific members invitation
      this.pushInvitedMembersOnly();
      this.feedback = true
      setTimeout(() => {
        this.feedback = false;
      }, 2000);
    }
  }
  user = signal<any>(null);
  async searchUser() {
    this.isSelected = false;
    this.searchInput = document.getElementById('searchInput') as HTMLInputElement;
    if (this.searchInput.value.length < 3) {
      this.open.set(false);
    } else {
      this.searchInput.value = this.searchInput.value.trim();
      if (this.user() === null) {
        this.user.set(await this.userService.getAllUsers());
      }
      this.filteredUsers = this.user()?.filter((user: User) => user.username.toLowerCase().includes(this.searchInput!.value.toLowerCase()));

      // console.log('filteredUsers', this.filteredUsers)
      this.open.set(true);
    }
  }

  async pushInvitedMembersOnly() {
    const channel = await this.supabase
      .from('chat_rooms')
      .insert({
        message_type: 'channel',
        name: this.data.channelName,
        description: this.data.channelDescription,
        created_at: new Date().toISOString(),

      })
      .select()
      .single()
    // console.log('channel', channel)
    if (!channel.data || channel.error) {
      // console.log('channel.data', channel.data, 'channel.error', channel.error)
      return
    }
    let specificMembers = this.selectedUsers.map((user) => ({

      user_id: user.uuid,
      role: 'member',
      chat_room_id: channel.data.uuid
    }))

    debugger;
    const { data, error } = await this.supabase
      .from('chat_room_members')
      .insert(specificMembers) // hier werden die mitlgieder in die neue Tabelle eingefügt, damit sie mitlgied des neuen Channels werden
      .select()

    // console.log('data', data, 'error', error)
    if (!data || error) {
      // console.log('data', data, 'error', error)
      return
    }
    if (!error) this.dialog.closeAll();
  }

  async pushDataIntoSupabase() {
    // console.log('channelName', this.data.channelName, 'channelDescription', this.data.channelDescription)
    const channel = await this.supabase
      .from('chat_rooms')
      .insert({
        message_type: 'channel',
        name: this.data.channelName,
        description: this.data.channelDescription,
        created_at: new Date().toISOString(),

      })
      .select()
      .single()
    // console.log('channel', channel)
    if (!channel.data || channel.error) {
      // console.log('channel.data', channel.data, 'channel.error', channel.error)
      return
    }

    //holt alle Mitglieder der Welcome-Channel, um sie dann unten zu benutzen
    const { data: memberData, error: memberError } = await this.supabase
      .from('chat_rooms')
      .select('name, uuid, chat_room_members!inner(chat_room_id, user_id, role)')
      .eq('name', 'Welcome-Channel')
      .single()
    if (!memberData || memberError) {
      // console.log('memberData', memberData, 'memberError', memberError)
      return
    }

    const { data: { session } } = await this.supabase.auth.getSession();
    const ownId = session?.user.id;
    if (!ownId) return;
    // überführt alle einträge in ein neues Objekt und ersetzt die chat_room_id mit der id des neuen Channels
     // Änderung der typisierung zu any, um die Typfehler zu vermeiden
    let members = memberData.chat_room_members.filter((member) => member.user_id !== ownId).map((member) => ({
      ...member,
      chat_room_id: channel.data.uuid,

    }))
    // console.log('members', members)
    // console.log('ownId', this.data.userId)
    const { data, error } = await this.supabase
      .from('chat_room_members')
      .insert(members) // hier werden die mitlgieder in die neue Tabelle eingefügt, damit sie mitlgied des neuen Channels werden
      .select()

    // console.log('data', data, 'error', error)
    if (!data || error) {
      // console.log('data', data, 'error', error)
      return
    }
    if (!error){
      this.feedback = true
      setTimeout(() => {
        this.dialog.closeAll();
        this.feedback = false;
      }, 2000)
    } 
  }

  selectedUsers: User[] = [];
  selectUser(user: User) {
    // debugger;
    // console.log('user ausgewählt', user)

    this.searchInput!.value = '';
    this.searchInput?.focus();
    this.isSelected = true;
    let searchBar = document.querySelector('.selectMembers') as HTMLInputElement;
    this.selectedUsers.push(user);
    this.inputActive = false;

  }

  removeUser(user: User) {
    let index = this.selectedUsers.indexOf(user);
    this.selectedUsers.splice(index, 1);
    //schauen ob mehere ausgewählt werden können ===================
  }
}
