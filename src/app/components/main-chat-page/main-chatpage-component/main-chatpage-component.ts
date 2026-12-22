import { Component, inject, signal } from '@angular/core';
import { Inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ChannelUserSelectionComponent } from '../channel-user-selection-component/channel-user-selection-component';
import { DirectMessagesComponent } from '../direct-messages-component/direct-messages-component';

import { ProfileLogoutMiniComponent } from '../dialogs/profile-logout-mini-component/profile-logout-mini-component';
// import { User } from '@supabase/supabase-js';
import { Channel, Message, User } from '../../../interfaces/interfaces';
import { UserService } from '../../../services/user-service/user-service';
import { UserChatThreadService } from '../../../services/chat-service/user-chat-thread-service';
import { ChangeDetectorRef } from '@angular/core';
import { ViewChild } from '@angular/core';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { viewChild } from '@angular/core';
import { effect } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';

@Component({
  selector: 'app-main-chatpage-component',
  imports: [ChannelUserSelectionComponent, DirectMessagesComponent],
  templateUrl: './main-chatpage-component.html',
  styleUrl: './main-chatpage-component.scss',
})
export class MainChatpageComponent {
  dm = viewChild(DirectMessagesComponent)
  @ViewChild(ChannelUserSelectionComponent) channelUserSelection!: ChannelUserSelectionComponent;
  @ViewChild('profileLogoutMiniMenu', { static: false }) profileLogoutMiniMenu!: Element;
  public directChat = inject(UserChatThreadService)
  userService = inject(UserService);

  selectedUser = signal<User | null>(null);
  selectedChannel = signal<Channel | null>(null);
  mobileChoosen = signal(false)
  selectSlideToLeft = signal(false)

  threadsComponent = signal<string | null>(null);
  openthreadsComponent = signal<boolean>(false);
  threadId = signal<string | null>(null);

  messagesForSearching = signal<any[]>([]);
  devSpaceChannel = signal<boolean>(false);
  constructor(@Inject(DOCUMENT) private document: Document, private changeDetectorRef: ChangeDetectorRef, @Inject(Dialog) private dialog: Dialog, private overlay: Overlay,
    private userChatThreadService: UserChatThreadService,
    private breakpointObserver: BreakpointObserver
  ) {
    this.document = document;
    this.addBodyClassForMain();
    this.fillTreadsSignal();
    effect(() => {
      this.userService.currentUser()
    })

    this.breakpointObserver
      .observe('(max-width: 900px)')
      .subscribe(({ matches }) => {
        if (matches) {
          this.dialog.getDialogById('thread-dialog')?.close();
        }
      });
  }
readonly DEFAULT_MALE_AVATAR = './images/male_Avatar1.svg';
  readonly status_online = './icons/status_online.svg';
  readonly status_offline = './icons/status_offline.svg';
  fillTreadsSignal() {
    this.threadsComponent.set('threadsComponent');
  }

  addBodyClassForMain() {
    this.document.body.classList.add('mainUserPage');

  }

  async ngOnInit() {
    this.userService.currenTUser();
    let currentUser = await this.userService.getCurrentSignedInUser();
    this.userService.currentUser.set(currentUser ?? null);
    this.changeDetectorRef.detectChanges();
  }

  openOrCloseDevSpace(choise: boolean) {
    if (choise === true) {
      this.unselectMemberAndChannel();
      this.devSpaceChannel.set(choise);
      this.selectedChannel.set(null);
      this.selectedUser.set(null);
      this.directChat.userChat.set([]);
    } else {
      this.devSpaceChannel.set(choise);
    }
  }


  checkSpaceForThreads(id: string) {
    if (document.querySelector('app-channel-user-selection-component')?.clientWidth !== 0) {
      this.directChat.selectedThreadId.set(id!)
      this.directChat.pullThreadMessagesForReplies()
      const dialogRef = this.dialog.open(DirectMessagesComponent,
        { width: '600px',
          height: '80vh',
          panelClass: 'thread-dialog',
          data: {
            chat: this.directChat.replies()},
          id: 'thread-dialog',
          hasBackdrop: true,
          autoFocus: true,
          positionStrategy: this.overlay.position().global().centerHorizontally().centerVertically()
        })
      this.pushNeededReferences(dialogRef)
    } else {
      this.threadsComponent.set('threadsComponent');
      this.openthreadsComponent.set(true)
    }
  }

  pushNeededReferences(dialogRef: DialogRef<unknown, DirectMessagesComponent>) {
    dialogRef.componentRef?.setInput('mode', 'thread');
    dialogRef.componentRef?.setInput('threadsComponent', 'threadsComponent');
    dialogRef.componentRef?.setInput('selectedChannel', this.selectedChannel());
    dialogRef.componentRef?.setInput('selectedUser', this.selectedUser());
  }


  unselectMemberAndChannel() {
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
  }


  ngOnDestroy() {
    this.document.body.classList.remove('mainUserPage');
  }

  getChoiceFromSelectionComponent(selectedUser: User) {
    this.selectedUser.set(selectedUser);
    this.selectedChannel.set(null);
    this.onMobileChoosen(true)
    this.onSelectSlideToLeft(true)
  }

  onMobileChoosen(choosen: boolean) {
    this.mobileChoosen.set(choosen)
  }

  onSelectSlideToLeft(choosen: boolean) {
    this.selectSlideToLeft.set(choosen)
  }


  slideBackToSelectWindow() {
    let choosen = false;
    this.mobileChoosen.set(choosen)
    this.selectSlideToLeft.set(choosen)
  }


  onOpenMobileThreadsComponent(open: boolean) {
    this.openthreadsComponent.set(open)
  }


  getChoiceFromChannelSelectionComponent(selectedChannel: Channel) {
    this.selectedChannel.set(selectedChannel);
    this.selectedUser.set(null);

  }


  selectUserFromDialog(user: User) {
    if (!this.channelUserSelection) return
    this.channelUserSelection.selectUserAndEmitToParentComponent(user, event);
  }


  openProfileLogoutMiniMenu() {
    let isMobile = window.innerWidth <= 350;
    let dynamicOffset = isMobile ? -250 : -270;
    this.dialog.open(ProfileLogoutMiniComponent,
      {
        positionStrategy: this.overlay.position()
          .flexibleConnectedTo(this.profileLogoutMiniMenu)
          .withPositions([{
            originX: 'center',
            originY: 'center',
            overlayX: 'start',
            overlayY: 'top',
            offsetY: 30,
            offsetX: dynamicOffset,
          }]).withViewportMargin(35)
          .withPush(false),
        width: '282px',
        minWidth: '282px',
        height: '181px',
        panelClass: 'profileLogoutMiniDialog',
        data: {
          title: 'profileLogoutMiniDialog'
        },
      }
    )
  }

  async searchForTextMessagesInChannelsAndPrivateMessages() {
    let input: HTMLInputElement | null = document.querySelector('#devSearch')
    if (input?.value.trim() === '' || input?.value === undefined || input.value === null || input.value === ' ') return
    if (input.value.trim().length > 2) {
      const allMessages = await this.userChatThreadService.getAllMessagesForSearchingPuropose();
      allMessages?.forEach((message: Message) => {
        if (message.content.toLowerCase().includes(input.value.trim().toLowerCase())) {
          this.directChat.userChat.set([...this.messagesForSearching(), message])
        }
      })
    } else if (input.value.trim().length < 3) {
      this.dm()?.showMessagesFromSelectedChannelOrUser()
    }
  }
}
