import { Component, Inject } from '@angular/core';
import { Dialog, DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { FormControl } from '@angular/forms';
import { createClient } from '@supabase/supabase-js';
import { environment } from '../../../../../environment/environment_prod';
import { ChangeDetectorRef } from '@angular/core';
import { Channel, Members, User } from '../../../../interfaces/interfaces';
import { supabaseClient } from '../../../../services/supabase.client';


export interface AddMemberToChannelDialogData {
  title: string,
  channel: Channel
}
type MemberSearchResult = Pick<User, 'uuid' | 'username' | 'avatar_url'>;

@Component({
  selector: 'app-add-member-to-channel-component',
  imports: [],
  templateUrl: './add-member-to-channel-component.html',
  styleUrl: './add-member-to-channel-component.scss',
})
export class AddMemberToChannelComponent {
  supabase = supabaseClient
  memberList = new FormControl();
  
  constructor(@Inject(DIALOG_DATA) public data: AddMemberToChannelDialogData, @Inject(DialogRef) public dialogRef: DialogRef<AddMemberToChannelComponent>
    , private cd: ChangeDetectorRef) {
    this.data = data

  }
  open: boolean = false
  searchInput: string = ''
  filterResult: MemberSearchResult[] = []
  closeDialog() {
    this.dialogRef.close();
  }

  async memberListHelperFunction() {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('username, avatar_url, uuid')
      .order('username', { ascending: true });
    if (!data || error) return

    return data ?? []
  }

  async searchingForMembers(event?: Event) {
    const input = (event?.target ?? document.querySelector('.memberInputField')) as HTMLInputElement | null;
    // debugger;
    if (!input) {
      this.open = false;
      this.cd.detectChanges();
      return [];
    }

    this.searchInput = input.value;
    // console.log(this.searchInput.value);
    const data = await this.memberListHelperFunction()
    const term = input.value.toLowerCase();
    this.filterResult = (data ?? []).filter((item) => item.username.toLowerCase().includes(term))
    // debugger;
    if (this.filterResult.length > 0 && this.searchInput.valueOf().length > 0) {
      this.open = true;
      // this.cd.detectChanges()
    } else if(this.searchInput.valueOf().length == 0) {
      this.open = false
      this.cd.detectChanges()
    }
    // this.cd.detectChanges()
    // console.log('memberList', this.filterResult);
    return this.filterResult && this.open
  }

  

  removeUser(user: Members) {
    let index = this.members.indexOf(user);
    this.members.splice(index, 1);
    this.memberfit = false
  }

  members: Members[] = []
  memberfit: boolean = false
  selectMemberToAdd(member: MemberSearchResult) {
    // console.log(member);
    let input = document.querySelector('.memberInputField') as HTMLInputElement
    // input.style.display = 'none'
    let memberList = document.querySelector('.MemberDropdownList') as HTMLInputElement
    this.open = false
    this.members.push(member as Members)

    let choosenMemberName = document.querySelectorAll('.selectedMembers') as NodeListOf<HTMLDivElement>;
    if (choosenMemberName.length > 0) {
      this.memberfit = true
    }
    let close = document.querySelector('.closeIcon') as HTMLInputElement
    // if (!choosenMember) return

    if (close) {
      close.style.cursor = 'pointer'
      close.addEventListener('click', () => {
        this.unselectMemberToAdd(); // 'this' funktioniert hier!
      });
    }
    input.value = ''
  }
  pushMemberToChannel() {
    // debugger;
    this.addMemberToChannelInSupabase()
    this.unselectMemberToAdd()
  }
  unselectMemberToAdd() {
    // debugger;
    let wrapper = document.querySelector('.inputWrapper') as HTMLInputElement
    wrapper.innerHTML = ``
    wrapper.innerHTML = /*html*/`<input class="memberInputField"  type="text" placeholder="Suche" formControl="memberList">`
    wrapper.addEventListener('input', () => {
      this.searchingForMembers(event);
    })
    let input = document.querySelector('.memberInputField') as HTMLInputElement
    if (input) {
      input.style.display = 'flex'
      input.style.maxHeight = '40px'
      input.style.border = 'none'
      input.style.outline = 'none'
      this.cd.detectChanges()
    }

    let memberList = document.querySelector('.MemberDropdownList') as HTMLInputElement
    if (memberList) {
      memberList.style.display = 'flex'
      memberList.style.maxHeight = 'auto'
      this.open = false
      this.cd.detectChanges()
    }
    let choosenMember = document.querySelector('.memberAvatar') as HTMLInputElement
    let choosenMemberName = document.querySelector('.selectedMember') as HTMLInputElement
    let close = document.querySelector('.closeIcon') as HTMLInputElement
    if (!choosenMember) return
    choosenMember.style.height = '0px'
    choosenMember.style.width = '0px'
    choosenMemberName.style.display = 'none'
    if (close) {
      close.style.cursor = 'pointer'
    }
  }

  async addMemberToChannelInSupabase() {
    const choosenMember = document.querySelector('.selectedMember') as HTMLInputElement
    const memberList = await this.memberListHelperFunction()
    const memberUsername = choosenMember.innerText.trim()
    let name = memberList?.find((item) => item.username == memberUsername)
    if (!name) return
    let uuid = name.uuid
    if (!choosenMember) return
    // console.log(memberUsername)
    // debugger;
    const { data, error } = await this.supabase
      .from('chat_room_members')
      .insert({
        chat_room_id: this.data.channel.uuid,
        user_id: uuid,
        role: 'member'
      });
    if (!data || error) return
    // console.log('inserted Data', data)
  }

}

