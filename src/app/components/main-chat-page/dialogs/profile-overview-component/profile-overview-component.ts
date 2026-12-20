import { Component, Inject } from '@angular/core';
import { Dialog, DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { UserService } from '../../../../services/user-service/user-service';
import { ChannelUserSelectionComponent } from '../../channel-user-selection-component/channel-user-selection-component';
import {computed } from '@angular/core';
import { ProfileInfos, DialogMember, User, Members } from '../../../../interfaces/interfaces';
export interface ProfileOverviewDialogData {
  channel: DialogMember[];
  member: string;
  title?: string;
  closeOnlyThis?: boolean;
  onSelectUser?: (user: DialogMember) => void;
  onLeft?: () => void;
}

@Component({
  selector: 'app-profile-overview-component',
  imports: [],
  templateUrl: './profile-overview-component.html',
  styleUrl: './profile-overview-component.scss',
})

export class ProfileOverviewComponent {

  constructor(@Inject(Dialog) private dialog: Dialog, @Inject(DialogRef) private dialogRef: DialogRef<ProfileOverviewComponent>, 
  @Inject(DIALOG_DATA) public data: ProfileOverviewDialogData, private userService: UserService) {
  
    this.data = data
    this.showData()
  }

  readonly status_online = './icons/status_online.svg';
  readonly status_offline = './icons/status_offline.svg';
showData() {
  // console.log('incoming Data Dialog ===================', this.data)
  this.switchMessageButton()
}


profile = computed(() =>
  this.userService.userTable().find(u => u.uuid === this.data.member)
  ?? this.data.channel.find((u: Members) => u.uuid === this.data.member)
);

switchMessageButton() {
this.data.channel.find((user: Members) => user.uuid == this.data.member)?.activity_status === true ? this.sendMessage = false : this.sendMessage = true
}

closeDialog(){
  // Nur diesen Dialog schließen, wenn der Aufrufer es verlangt (z.B. aus dem Channel-Info-Dialog)
  if (this.data?.closeOnlyThis) {
    // console.log('close only this dialog')
    this.dialogRef.close()
    return
  }
  this.dialog.closeAll()
}

sendMessage = false
openDirektMessageWithThisUser() {
  const selectedUser: DialogMember | undefined = this.data.channel.find((user: Members) => 
    user.uuid === this.data.member)
    this.sendMessage = true
    this.data.onSelectUser?.(selectedUser as DialogMember)
    this.dialog.closeAll()
  }
}



