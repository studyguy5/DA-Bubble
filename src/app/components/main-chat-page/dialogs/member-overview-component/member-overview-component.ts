import { Component, computed, ElementRef, Inject, signal, WritableSignal } from '@angular/core';
import { DIALOG_DATA, Dialog } from '@angular/cdk/dialog';
import { DialogRef } from '@angular/cdk/dialog';
import { createClient } from '@supabase/supabase-js';
import { environment } from '../../../../../environment/environment_prod';
import { input, effect } from '@angular/core';
import { Channel } from '../../../../interfaces/interfaces';
import { ProfileOverviewComponent } from '../../dialogs/profile-overview-component/profile-overview-component';
import { ViewChild } from '@angular/core';
import { AddMemberToChannelComponent } from '../add-member-to-channel-component/add-member-to-channel-component';
import { Overlay } from '@angular/cdk/overlay';
import { UserService } from '../../../../services/user-service/user-service';


// export interface MemberOverviewDialogData {
//   user_id: string;
//   chat_room_id: string;
//   avatar_url: string;
// }

interface MemberOverviewDialogData {
  title: string;
  channel: Channel;
  onSelectUser?: (chatRoomId: string, userId: string) => void;
  members: ProfileMember[]
}
interface ProfileMember {
  username: string;
  avatar_url: string | null;
  activity_status: boolean;
  uuid: string;
}

@Component({
  selector: 'app-member-overview-component',
  imports: [],
  templateUrl: './member-overview-component.html',
  styleUrl: './member-overview-component.scss',
})
export class MemberOverviewComponent {
  supabase = createClient(environment.supabaseUrl, environment.supabasePublishKey)
  @ViewChild('addMemberAnchor', { static: false }) addMemberAnchor!: ElementRef;
  members = signal<ProfileMember[]>([])
  memberWithAvatar = signal<ProfileMember[]>([])
  // @ViewChild(ChannelUserSelectionComponent) channelUserSelection!: ChannelUserSelectionComponent;
  constructor(@Inject(DIALOG_DATA) public channelData: MemberOverviewDialogData, 
  @Inject(DialogRef) public dialogRef: DialogRef<MemberOverviewComponent>, @Inject(Dialog) private dialog: Dialog, @Inject(Overlay) public overlay: Overlay
, @Inject(UserService) private userService: UserService) {
  
  this.memberWithAvatar.set(this.channelData.members)
  this.getOwner()
  effect(() => {
    // console.log('members =====??????', this.channelData.members)
    
  })
  }

  memberList = computed(() =>
  this.channelData.members.map(m =>
    this.userService.userTable().find(u => u.uuid === m.uuid) ?? m
  )
);

  readonly status_online = '/icons/status_online.svg';
  readonly status_offline = '/icons/status_offline.svg';
  owner = signal<ProfileMember | null>(null)
  getOwner() {
    let currentUser = this.supabase.auth.getSession()
    currentUser.then((data) => {
      // console.log('currentUser', data.data?.session?.user?.id)
      this.owner.set(this.channelData.members.find((member) => member.uuid == data.data?.session?.user?.id) ?? null)
      // console.log('owner', this.owner)
    })
  }
  

  closeDialog() {
    this.dialogRef.close();
  }
  rightProfile: ProfileMember | undefined
  async openProfileOverviewDialog(member_uuid: string) {
      // const channel = this.selectedChannel();
      // if (!channel) {
      //   console.warn('Kein Channel ausgewählt – Dialog wird nicht geöffnet.');
      //   return;
      // }
      // debugger;
      let memberData = this.memberWithAvatar()
      this.rightProfile = memberData.find((item) => 
      item.uuid == member_uuid
      )
      // console.log('memberData', memberData)
      this.dialog.open(ProfileOverviewComponent,
        // {
        //   positionStrategy: this.overlay.position()
        //     .flexibleConnectedTo(this.anchorDiv)
        //     .withPositions([{
        //       originX: 'center',
        //       originY: 'center',
        //       overlayX: 'end',
        //       overlayY: 'bottom',
        //       offsetY: 0,
        //       offsetX: 20
        //     }])
        //     // .withFlexibleDimensions(true)
        //     // .withViewportMargin(0)
        //     .withPush(true),
        {
          width: '500px',
          minHeight: '405px',
          maxHeight: '705px',
          panelClass: 'ProfileOverviewDialog',
          data: {
            title: 'add member to channel',
            channel: memberData,
            member: member_uuid,
            closeOnlyThis: true,
            onSelectUser: this.channelData.onSelectUser
          },
  
        }
      )
    }

    openAddMemberToChannelDialog() {
    // //  const channel = this.selectedChannel();
    //       if (!channel) {
    //         return;
    //       }
    // console.log('this diolog is open')
          this.dialog.open(AddMemberToChannelComponent,
      
            {
              // positionStrategy: this.overlay.position().global().centerVertically(),
              positionStrategy: this.overlay.position()
                .flexibleConnectedTo(this.addMemberAnchor)
                .withPositions([{
                  originX: 'center',
                  originY: 'center',
                  overlayX: 'end',
                  overlayY: 'top',
                  offsetY: -180,
                  offsetX: 20
                }])
                .withFlexibleDimensions(true)
                .withViewportMargin(0),
                // .withPush(true),
              width: '514px',
              // height: '300px',
              minHeight: '300px',
              // maxHeight: 'fit-content',
              maxHeight: 'fit-content',
              panelClass: 'addMemberToChannelDialog',
              data: {
                title: 'add member to channel',
                channel: this.channelData.channel
              },
            }
          )
        }
}
