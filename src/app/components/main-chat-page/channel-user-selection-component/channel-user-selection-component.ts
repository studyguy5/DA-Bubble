import { Component, Inject, effect } from '@angular/core';
import { UserService } from '../../../services/user-service/user-service';
import { UserChatThreadService } from '../../../services/chat-service/user-chat-thread-service';
import { output, signal } from '@angular/core';
import { User, Channel, Message, MessageWithRoomType } from '../../../interfaces/interfaces';
import { CreateChannelComponent } from '../dialogs/create-channel-component/create-channel-component';
import { Dialog, DialogConfig } from '@angular/cdk/dialog';
import { DatePipe } from '@angular/common';
import { TagMembersComponent } from '../dialogs/tag-members-component/tag-members-component';
import { MemberExpression } from 'typescript';
import { CurrentUserProfile } from '../../../interfaces/interfaces';


@Component({
  selector: 'app-channel-user-selection-component',
  imports: [DatePipe],
  templateUrl: './channel-user-selection-component.html',
  styleUrl: './channel-user-selection-component.scss',
})
export class ChannelUserSelectionComponent {
  channelIsOpen = true
  collapsingListIsOpen = true
  memberListIsOpen = false
  memberListVisible = true
  wasOpenBefore = signal(false)
  selectBoxIsOpen = true
  isMinimized = false
  // avatars: string[]
  initChannel: Channel | null = null


  readonly DEFAULT_MALE_AVATAR = '/images/male_Avatar1.svg';
  readonly DEFAULT_FEMALE_AVATAR = '/images/female_Avatar1.svg';

  readonly status_online = '/icons/status_online.svg';
  readonly status_offline = '/icons/status_offline.svg';

  selectedUser = output<User>()
  selectedChannel = output<Channel>()
  devSpaceChannel = output<boolean>()

  allMessagesForSearchingMobile = signal<any[]>([])

  constructor(public userService: UserService, public userChatThreadService: UserChatThreadService, @Inject(Dialog) private dialog: Dialog) {
    effect(() => {

      this.selectFirstChannelAtStart()
    })
    setTimeout(() => {
      this.changeOpenDelay()

    }, 200)

  }
  active = false
  devSpaceOpen = false
  openDevSpace(choise: boolean) {
    // console.log('openDevSpace')

    this.devSpaceChannel.emit(choise);
    
    if (innerWidth < 900) {
    this.openSelectedOnMobile()
  }
  }

  async selectFirstChannelAtStart() {
    let welcomeChannelId = await this.userService.getWelcomeChannelId()
    await this.userService.getAllChannels()
    // debugger;
    let channel = this.userService.channelTable()[0]
    const member: boolean | undefined = await this.userService.getCurrentSignedInUserIDAndCheckMembership()
    if (!member) {
      await this.userService.inviteUserToWelcomeChannel(welcomeChannelId?.uuid)
      this.selectChannelFirstTime(welcomeChannelId as any)
    } else {
      this.selectChannelFirstTime(channel as any)
    }
    // console.log('automatische Selection', welcomeChannelId)


  }
  mobileChoosen = output<boolean>()
  selectSlideToLeft = output<boolean>()
  selectUserAndEmitToParentComponent(user: User, event: Event | undefined) {
    let allMembers = document.querySelectorAll('.member') as NodeListOf<HTMLDivElement>;
    let allChannels = document.querySelectorAll('.channel') as NodeListOf<HTMLDivElement>;
    if (allChannels) {
      allChannels.forEach(member => {
        member.classList.remove('active')
      })
    }
    allMembers.forEach(member => {
      member.classList.remove('active')
    })
    let target = event?.target as HTMLElement;
    target.classList.add('active')
    // console.log('Selected User???????????============', user)
    this.selectedUser.emit(user)
    this.openDevSpace(false)
    if (innerWidth < 900) {
    this.openSelectedOnMobile()
  }
  }


  selectChannelFirstTime(channel: Channel) {
    // debugger;
    this.selectedChannel.emit(channel)
  }
  selectChannelAndEmitToParentComponent(selectedChannel: Channel, event: Event | undefined) {
    let allChannels = document.querySelectorAll('.channel') as NodeListOf<HTMLDivElement>;
    let allMembers = document.querySelectorAll('.member') as NodeListOf<HTMLDivElement>;
    allMembers.forEach(member => {
      member.classList.remove('active')
    })
    if (allChannels) {
      allChannels.forEach(member => {
        member.classList.remove('active')
      })
      let target = event?.target as HTMLElement;
      target.classList.add('active')
    }

    this.selectedChannel.emit(selectedChannel)
    this.openDevSpace(false)
    if (innerWidth < 900) {
    this.openSelectedOnMobile()
  }
  }
  
  
  redirectToChannelOrPrivateRoom(message: MessageWithRoomType) {
    const messageType = message?.chat_rooms?.message_type;

    if (messageType === 'channel') {
      const channel = this.userService.channelTable()
        .find(item => item.uuid === message.chat_room_id);

      if (channel) {
        this.selectedChannel.emit(channel);
        this.openDevSpace(false);
      }

      
    }
    if (messageType === 'private') {
      const user = this.userService.userTable()
        .find(item => item.uuid === message.chat_room_id);
      if (user) {
        this.selectedUser.emit(user);
        this.openDevSpace(false);
      }

    }
    if (innerWidth < 900) {
    this.openSelectedOnMobile()
  }
}

openSelectedOnMobile(){
  this.mobileChoosen.emit(true)
  this.selectSlideToLeft.emit(true)
}
  showChannels() {
    this.channelIsOpen = !this.channelIsOpen
    this.collapsingListIsOpen = !this.collapsingListIsOpen
  }

  showMemberList() {
    this.memberListIsOpen = !this.memberListIsOpen
    this.memberListVisible = !this.memberListVisible
  }

  changeOpenDelay() {
    this.wasOpenBefore.update(boolean => !boolean)
  }

  collapseSelectBox() {
    this.selectBoxIsOpen = !this.selectBoxIsOpen
    this.isMinimized = !this.isMinimized
  }

  openDialog() {

    // debugger;
    // console.log('openDialog')
    this.dialog.open(CreateChannelComponent,
      {
        width: '872px',
        // maxWidth: 'calc(100vw - 2rem)',
        height: '539px',
        // maxHeight: 'calc(90dvh - 2rem)',
        panelClass: 'createChannelDialog',
        data: {
          title: 'Create Channel'
        },

      }
    )
  }

  searchedMembers: User[] | null = null
  searchedChannels: Channel[] | null = null
  async searchForTextMessagesInChannelsAndPrivateMessagesMobile() {
    let input: HTMLInputElement | null = document.querySelector('.mobileSearchBar')
    const searchText = input?.value.trim().toLowerCase();
    const userOrChannelSearch = searchText?.slice(1).trim() ?? '';
    if (input && input.value.trim().length < 1) {
      this.allMessagesForSearchingMobile.set([])
      this.searchedMembers = null
      this.searchedChannels = null
      return;
    }
    if(input && input.value.startsWith('@')){
      // debugger;
      let members = this.userService.userTable()
      this.searchedMembers = members.filter(member => member.username.toLowerCase().includes(userOrChannelSearch))
      this.allMessagesForSearchingMobile.set([])
      return;
    }
    if(input && input.value.startsWith('#')){
      let channels = this.userService.channelTable()
      this.searchedChannels = channels.filter(channel => channel.name.toLowerCase().includes(userOrChannelSearch))
      this.allMessagesForSearchingMobile.set([])
      return;
    }
    // console.log('input.value', input.value)
    const allMessages = await this.userChatThreadService.getAllMessagesForSearchingPuropose();

    if (searchText === '' || searchText !==
      input?.value.trim().toLowerCase()) {
      return;
    }
    const matches = allMessages
      ?.filter(message => message.content?.toLowerCase().includes(input?.value.trim().toLowerCase())
      ) ?? [];

    this.allMessagesForSearchingMobile.set(matches);



  }

}
