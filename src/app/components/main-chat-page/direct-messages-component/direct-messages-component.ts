import { Component, Inject, ViewChild, viewChild, ElementRef, AfterViewInit, computed, inject } from '@angular/core';
import { input, effect, signal, Input } from '@angular/core';
import { User, Channel, ChannelMember, Message, ChatRoomMember, Members } from '../../../interfaces/interfaces';
import { Dialog } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { ChannelInfoComponent } from '../dialogs/channel-info-component/channel-info-component';
import { AddMemberToChannelComponent } from '../dialogs/add-member-to-channel-component/add-member-to-channel-component';
import { TagMembersComponent } from '../dialogs/tag-members-component/tag-members-component';
import { ProfileOverviewComponent } from '../dialogs/profile-overview-component/profile-overview-component';
import { createClient, RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { environment } from '../../../../environment/environment_prod';
import { MemberOverviewComponent } from '../dialogs/member-overview-component/member-overview-component';
// import { ProfileOverviewComponent } from '../profile-overview-component/profile-overview-component';
// import { V } from '@angular/cdk/keycodes';
import { DatePipe } from '@angular/common';
import { UserService } from '../../../services/user-service/user-service';
import { EditMessageService } from '../../../services/edit-service/edit-message-service';
import { Emoji } from '../../../interfaces/interfaces';
import { UserReactionService } from '../../../services/user-reaction-service/user-reaction-service';
import { UserChatThreadService } from '../../../services/chat-service/user-chat-thread-service';
import getCaretCoordinates from 'textarea-caret';
import { OverlayRef, FlexibleConnectedPositionStrategy } from '@angular/cdk/overlay';
import { EmojiPickerComponent } from '../dialogs/emoji-picker-component/emoji-picker-component';
import twemoji from '@twemoji/api';
import { JsonPipe } from '@angular/common';
import { output } from '@angular/core';
import { afterRenderEffect } from '@angular/core';

interface ProfileMember {
  username: string;
  avatar_url: string | null;
  uuid: string;
}

@Component({
  selector: 'app-direct-messages-component',
  imports: [DatePipe],
  templateUrl: './direct-messages-component.html',
  styleUrl: './direct-messages-component.scss',
})
export class DirectMessagesComponent {

  readonly DEFAULT_MALE_AVATAR = '/images/male_Avatar1.svg';

  @Input() selectUserFromDialog: (user: any) => void = () => { };
  @ViewChild('addMemberDiv', { static: false }) anchorDiv!: ElementRef;
  @ViewChild('tagMembersDiv', { static: false }) anchorDiv2!: ElementRef;
  @ViewChild('topInputField', { static: false }) anchorDiv3!: ElementRef;
  @ViewChild(MemberOverviewComponent) memberOverviewComponent!: MemberOverviewComponent;
  uuid: any
  channel: any
  filteredMembers = signal<Members[]>([])
  members = signal<ChannelMember[] | null>([])
  twemoji = twemoji
  supabase = createClient(environment.supabaseUrl, environment.supabasePublishKey)

  selectedUser = input<User | null>(null)
  selectedChannel = input<Channel | null>(null)

  allMembers = signal<Members[]>([])
  // userChat = signal<Message[]>([])
  positionStrategy?: FlexibleConnectedPositionStrategy;
  emoji = signal<Emoji[]>([])

  threadsComponent = input<any | null>(null)
  openthreadsComponent = output<boolean>()
  mode = input<'main' | 'thread'>('main')
  allMessagesForSearching = input<any[]>([])
  devSpaceSwitch = input<boolean>(false)

  isLoading = signal<boolean>(false)
  scrollContainer = viewChild<ElementRef<HTMLElement>>('scrollContainer');
  membersWithAvatarForDialog = signal<Members[]>([])
  static showMessagesFromSelectedChannelOrUser: any;
  constructor(
    @Inject(Dialog) private dialog: Dialog,
    private overlay: Overlay, private userService: UserService, private userReactionService: UserReactionService,
    private editMessageService: EditMessageService
  ) {
    console.log('KLICK', this.channel?.uuid);
    afterRenderEffect(() => {
      const msgs: any = this.directChat.userChat()
      const element = this.scrollContainer()?.nativeElement
      // console.log('effect läuft', msgs?.length, this.scrollContainer()?.nativeElement)
      if (element) {
        element.scrollTo({ top: element.scrollHeight, behavior: 'smooth' })
      }
    })
    effect(() => {
      // this.members()
      if (this.mode() !== 'main') return;
      this.channel = this.selectedChannel();
      const participant = this.selectedUser();
      this.isLoading.set(!!this.channel || !!participant)
      // console.log('EFFECT-AUSWAHL', {

      //   channel: this.channel?.uuid,
      // });
      // console.log('devSpaceSwitch', this.devSpaceSwitch())
      this.showMessagesFromSelectedChannelOrUser()

    })
    this.subscribeToChanges()
    this.getProfiles()
    this.getAllReactions()
    this.addExtraClassForThreadsComponent()
    this.currentUser()
  }

  public directChat = inject(UserChatThreadService)
  ownMessage: string = ''
  async currentUser(): Promise<any> {
    let myself = await this.supabase.auth.getUser();
    if (myself.data?.user?.id) {
      this.ownMessage = myself.data?.user?.id
      console.log('currentUser', this.ownMessage)

    }
  }

  selectNextChannel() {
    const next: any = this.userService.channelTable().find(channel => channel.name === 'Welcome-Channel')
    if (next)
      console.log('channel wird gewählt ==============') // Liste ist nach dem Leave bereits aktualisiert
    this.selectedChannelChange.emit(next)
  }

  // openThreadsComponent: any = false
  addExtraClassForThreadsComponent() {
    // debugger;
    // console.log('threadsComponent input value from child', JSON.stringify(this.threadsComponent()))
    // if (this.mode() === 'thread') {
    //   document.documentElement.classList.add('threadView')
    // }
    return
  }

  count: any = 0
  async getAllReactions() {
    let reactions = await this.userReactionService.getReactions()
    this.emoji.set(reactions as any)
  }

  
  maxReactions = computed(() =>
    this.mode() === 'thread' || innerWidth < 768 ? 7 : 20
  );
  countEach = computed(() => {
    const counts = new Map<string, { emoji: string; anzahl: number }[]>();

    for (const reaction of this.emoji()) {

      if (!reaction.message_id || !reaction.emoji) continue;

      const messageReactions = counts.get(reaction.message_id) ?? []; // message id als key
      const existingReaction = messageReactions.find(item => item.emoji === reaction.emoji); //emoji suchen
    
      if (existingReaction) {
        existingReaction.anzahl += 1
      }else{
        messageReactions.push({ emoji: reaction.emoji, anzahl: 1 });
        counts.set(reaction.message_id, messageReactions);

      } 
    }

    return counts;
  })

  hiddenCount(messageId: string) {
  const list = this.countEach().get(messageId) ?? [];
  return list
    .slice(this.maxReactions())
    .reduce((sum, r) => sum + r.anzahl, 0);
}
  extend: any
  extendEmojiView(){
    this.extend = true
  }

  postEmojiToSupabase(emoji: string, message_uuid: string) {
    // debugger;
    this.userReactionService.pushReactions(emoji, message_uuid)

  }
  asReaction: boolean = false
  openEmojiPickerDialog(asReaction: boolean, event?: MouseEvent, message_uuid?: string) {

    const input = this.messageInput()?.nativeElement as HTMLTextAreaElement;
    let targetElement = event?.target as HTMLElement;

    const rightTextArea: any = targetElement.closest('.messageWrapper')?.querySelector('#editMessageInput') as HTMLTextAreaElement;

    if (!input) return
    let position: any = input.selectionStart ?? 0
    const coords = getCaretCoordinates(input, position)

    // x-Position des Cursors relativ zum Viewport
    const inputRect = input.getBoundingClientRect(); // method returns the size of an element and its position relative to the viewport.
    const cursorX = inputRect.left + coords.left;
    const cursorY = inputRect.top + coords.top;
    const anchorRect = this.anchorDiv2.nativeElement.getBoundingClientRect(); // chat div
    const anchorX = anchorRect.left;
    const anchorY = anchorRect.top;
    anchorRect.width = `0px`;
    anchorRect.height = `0px`;

    const offsetX = cursorX - anchorX - 50;
    const offsetY = cursorY - anchorY;

    const newposition = this.overlay.position().flexibleConnectedTo(this.anchorDiv2).withPositions([{
      originX: 'center',
      originY: 'bottom',
      overlayX: 'end',
      overlayY: 'bottom',
      offsetY: offsetY,
      offsetX: offsetX
    }])
    // Dialog ist schon offen → nur Position updaten
    // Wenn Dialog schon offen ist → Position updaten
    if (this.dialog.openDialogs.length > 0 && this.positionStrategy) {
      // debugger

      this.positionStrategy.withPositions([{
        originX: 'center',
        originY: 'bottom',
        overlayX: 'end',
        overlayY: 'bottom',
        offsetY: offsetY,
        offsetX: offsetX
      }]),

        this.positionStrategy.apply()
    } else {
      this.positionStrategy = newposition;
      let ref = this.dialog.open(EmojiPickerComponent,
        {
          autoFocus: '#messageInput',
          restoreFocus: true,
          positionStrategy: this.positionStrategy
            // .withFlexibleDimensions(true)
            .withViewportMargin(30)
            .withPush(true),
          width: '344px',
          height: '400px',
          panelClass: 'EmojiPickerDialog',
          data: {
            title: 'Create Channel'
          }

        }

      )
      ref.closed.subscribe((emoji: any) => {
        // debugger;

        if (emoji && !asReaction && rightTextArea === undefined) {
          input.value += emoji.unicode
        } else if (emoji && !asReaction && rightTextArea) {
          rightTextArea.value += emoji.unicode
        } else if (emoji && asReaction && message_uuid) {

          this.postEmojiToSupabase(emoji.unicode, message_uuid)
        }
      })
      input.focus();
    }
  }

  openInfoDialog() {
    const channel = this.selectedChannel();
    // console.log('channel in open Dialog', channel)
    if (!channel) {
      // console.warn('Kein Channel ausgewählt – Dialog wird nicht geöffnet.');
      return;
    }

    this.dialog.open(ChannelInfoComponent,
      {
        width: '872px',
        height: '616px',
        panelClass: 'createChannelDialog',
        data: {
          title: 'Create Channel',
          channel: channel,
          onLeft: () => this.selectNextChannel(),
        },

      }
    )
  }
  async openMemberOverviewDialog() {
    await this.searchingForMembers()
    const channel = this.selectedChannel();
    // console.log('anchorDiv', this.anchorDiv)
    this.dialog.open(MemberOverviewComponent,
      {
        positionStrategy: this.overlay.position()
          .flexibleConnectedTo(this.anchorDiv)
          .withPositions([{
            originX: 'center',
            originY: 'center',
            overlayX: 'end',
            overlayY: 'bottom',
            offsetY: 0,
            offsetX: 0
          }])
          // .withFlexibleDimensions(true)
          // .withViewportMargin(0)
          .withPush(true),
        width: '415px',
        height: '411px',
        panelClass: 'memberOverviewDialog',
        data: {
          title: 'View Members',
          channel: channel,
          members: this.membersWithAvatarForDialog(),
          onSelectUser: (user: any) =>
            this.selectUserFromDialog?.(user)
        },
      }
    )
  }

  async openProfileOverview(member_uuid: any) {
    await this.searchingForMembers()
    await this.openProfileOverviewDialog(member_uuid)
  }
  // membersWithAvatar = signal<ProfileMember[]>([])
  rightProfile: any
  async openProfileOverviewDialog(member_uuid: any) {
    // console.log('trigger openProfileOverviewDialog')
    //  debugger;
    let memberData = this.membersWithAvatarForDialog()
    this.rightProfile = memberData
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
        height: '705px',
        panelClass: 'ProfileOverviewDialog',
        data: {
          title: 'add member to channel',
          channel: this.rightProfile,
          member: member_uuid,
          onSelectUser: (user: any) =>
            this.selectUserFromDialog?.(user)
        },

      }
    )
  }

  async memberListHelperFunction() {
    let uuid = this.channel.uuid
    const { data, error } = await this.supabase
      .from('chat_room_members')
      .select('user_id, chat_room_id')
      .eq('chat_room_id', uuid)
    if (!data || error) return

    return data ?? []
  }

  async searchingForMembers() {
    // this.cd.detectChanges();
    const data = await this.memberListHelperFunction()
    // console.log('memberList Data', data)
    let memberIds = data?.map((item: any) => item.user_id)
    const { data: avatarUrl, error: avatarError } = await this.supabase
      .from('profiles')
      .select('avatar_url, username, uuid, activity_status, email')
      .in('uuid', memberIds as any)
      .order('username', { ascending: true });



    // this.memberWithAvatar.set(avatarUrl as any)
    this.membersWithAvatarForDialog.set(avatarUrl as any)
    // console.log('memberWithAvatar normal wurde gesetzt', this.membersWithAvatarForDialog())


    // debugger
    // console.log('filtered', this.channelData.filteredMembers)
    // console.log('incoming Data', this.membersWithAvatarForDialog())

    if (!avatarUrl || avatarError) return

    return avatarUrl
  }

  async listingMembersToTag() {
    if (this.channel !== null) {
      const data = await this.memberListHelperFunction()
      // console.log('memberList Data', data)
      let memberIds = data?.map((item: any) => item.user_id)
      const { data: avatarUrl, error: avatarError } = await this.supabase
        .from('profiles')
        .select('avatar_url, username, uuid, email')
        .in('uuid', memberIds as any)
        .order('username', { ascending: true });
      if (!avatarUrl || avatarError) return
      return avatarUrl
    } else {
      const { data: avatarUrl, error: avatarError } = await this.supabase
        .from('profiles')
        .select('avatar_url, username, uuid, email')
        .order('username', { ascending: true });
      // console.log('input on top', avatarUrl)
      if (!avatarUrl || avatarError) return
      return avatarUrl
    }

  }
  filtered: any = []
  memberData: any
  async openTagMembersDialog() {
    // await this.searchingForMembers()
    // debugger;
    let input = document.getElementById('messageInput') as HTMLTextAreaElement;
    let inputNeutral = document.getElementById('neutralInput') as HTMLTextAreaElement;
    if (!input && !inputNeutral) return
    const allchannels = this.userService.channelTable()


    let position1: any = input.selectionStart ?? 0
    let position2: any = inputNeutral?.selectionStart ?? 0
    position1 = input.value.length > 0 ? input.value.slice(0, position1) : inputNeutral.value.slice(0, position2)
    const atIndex = position1.length > 0 ? position1.lastIndexOf('@') : position2.lastIndexOf('@')
    const routeIndex = position1.lastIndexOf('#') ?? position2.lastIndexOf('#')

    const relevantPart = atIndex >= 0 ? position1.slice(atIndex + 1) : routeIndex >= 0 ? position1.slice(routeIndex + 1) : position1
    // console.log('relevantPart', relevantPart)


    const relevantPartNeutral = atIndex >= 0 ? position1.slice(atIndex + 1) : routeIndex >= 0 ? position1.slice(routeIndex + 1) : position1
    // console.log('relevantPartNeutral', relevantPartNeutral)
    const useDiv3 = inputNeutral?.value.length > 0

    if (!useDiv3) {
      const Memberdata = await this.listingMembersToTag()
      this.memberData = Memberdata
    } else {
      const MemberdataGlobal = this.allMembers()
      this.memberData = MemberdataGlobal
    }
    this.filtered = relevantPart ?? relevantPartNeutral
    // console.log('filtered member', this.filtered)
    this.filteredMembers.set(this.filtered)
    // basic Member Anzeige hier raus verlagern, damit es bei der eingabe von @ sofort erscheint und nicht erst gefetched werden muss ================
    if (!input) return
    let position: any = input.selectionStart ?? 0
    let positionNeutral: any = inputNeutral?.selectionStart ?? 0
    let before = input.value.slice(0, position)
    const coords = getCaretCoordinates(input, position)
    const cordsNeutral = inputNeutral ? getCaretCoordinates(inputNeutral, positionNeutral) : null

    // x-Position des Cursors relativ zum Viewport
    const inputRect = input.getBoundingClientRect(); // method returns the size of an element and its position relative to the viewport.
    const cursorX = inputRect.left + coords.left;
    const cursorY = inputRect.top + coords.top;

    const inputRectNeutral = inputNeutral ? inputNeutral.getBoundingClientRect() : null; // method returns the size of an element and its position relative to the viewport.
    const cursorXNeutral = inputRectNeutral && cordsNeutral ? (inputRectNeutral.left + cordsNeutral.left - 150) : null;
    const cursorYNeutral = inputRectNeutral && cordsNeutral ? (inputRectNeutral.top + cordsNeutral.top - 50) : null;
    // const difference = (this.anchorDiv2.nativeElement.offsetWidth / 2) - cursorX
    // Anchor-Element horizontal an die Cursor-Position setzen
    // Aktuelle Position des anchorDiv2 Elements
    const anchorRect = this.anchorDiv2.nativeElement.getBoundingClientRect();
    const anchorX = anchorRect.left + 310;
    const anchorY = anchorRect.top + 10;
    anchorRect.width = `0px`;
    anchorRect.height = `0px`;
    const anchorRect3 = this.anchorDiv3?.nativeElement.getBoundingClientRect();
    const anchorX3 = anchorRect3?.left + 210;
    const anchorY3 = anchorRect3?.top - 80
    anchorRect3 ? anchorRect3.width = `0px` : undefined;
    anchorRect3 ? anchorRect3.height = `0px` : undefined;
    // Offset berechnen: Differenz zwischen Cursor und Anchor
    const offsetX = cursorX - anchorX;
    const offsetY = cursorY - anchorY;

    const offsetX3 = cursorXNeutral ? cursorXNeutral - anchorX3 : undefined;
    const offsetY3 = cursorYNeutral ? cursorYNeutral - anchorY3 : undefined;
    // const offsetY3 = 100;
    // const membersWithAvatar = this.getSelectedMEMBERS(this.uuid)
    const channel = this.selectedChannel();
    // console.log('anchorDiv', this.anchorDiv3)
    const newposition = this.overlay.position().flexibleConnectedTo(inputNeutral?.value.length > 0 ? this.anchorDiv3 : this.anchorDiv2).withPositions([{
      originX: 'center',
      originY: useDiv3 ? 'top' : 'bottom',
      overlayX: 'center',
      overlayY: useDiv3 ? 'top' : 'bottom',
      offsetX: useDiv3 ? offsetX3 : offsetX,
      offsetY: useDiv3 ? offsetY3 : offsetY,
    }])
    const query = useDiv3 ? relevantPartNeutral : relevantPart;
    console.log('run', { useDiv3, relevantPart, relevantPartNeutral, query });
    // Dialog ist schon offen → nur Position updaten
    // Wenn Dialog schon offen ist → Position updaten
    if (this.dialog.openDialogs.length > 0 && this.positionStrategy) {
      const dlg = this.dialog.openDialogs[0].componentInstance;
      dlg.updateInputValue(query);
      this.dialog.openDialogs[0].componentInstance.updateInputValue(query);
      this.positionStrategy.withPositions([{
        originX: 'center',
        originY: useDiv3 ? 'top' : 'bottom',
        overlayX: 'center',
        overlayY: useDiv3 ? 'top' : 'bottom',
        offsetX: useDiv3 ? offsetX3 : offsetX,
        offsetY: useDiv3 ? offsetY3 : offsetY,
      }]),

        this.positionStrategy.apply()
      return; // Position updated sich automatisch


    } else {

      this.dialog.closeAll()
      this.positionStrategy = newposition;
      this.dialog.open(TagMembersComponent,
        {
          autoFocus: '#messageInput',
          restoreFocus: true,
          positionStrategy: this.positionStrategy
            // .withFlexibleDimensions(true)
            // .withViewportMargin(0)
            .withPush(true),
          width: '325px',
          height: 'fit-content',
          // height: '400px',
          panelClass: 'tagMembersDialog',
          data: {
            title: 'View Members',
            channel: channel ?? null, // aktueller Channel
            members: this.memberData, // alle Members
            query: relevantPart, // input Buchstaben bei @ oder #
            allchannel: allchannels, // alle Channels
            symbol: atIndex >= 0 ? '@' : routeIndex >= 0 ? '#' : ''
          },
        }
      )


    }
  }

  openAddMemberToChannelDialog() {
    const channel = this.selectedChannel();
    if (!channel) {
      // console.warn('Kein Channel ausgewählt – Dialog wird nicht geöffnet.');
      return;
    }
    this.dialog.open(AddMemberToChannelComponent,

      {
        positionStrategy: this.overlay.position()
          .flexibleConnectedTo(this.anchorDiv)
          .withPositions([{
            originX: 'center',
            originY: 'center',
            overlayX: 'end',
            overlayY: 'bottom',
            offsetY: 0,
            offsetX: 20
          }])
          // .withFlexibleDimensions(true)
          // .withViewportMargin(0)
          .withPush(true),
        width: '514px',
        height: 'fit-content',
        maxHeight: 'fit-content',
        panelClass: 'addMemberToChannelDialog',
        data: {
          title: 'add member to channel',
          channel: channel
        },

      }
    )
  }


  async getProfiles() {
    // debugger
    const profile = await this.userService.getProfileNames()
    this.allMembers.set(profile as any)
  }



  async showMessagesFromSelectedChannelOrUser() {
    // funktion optimieren, da zu langsam
    try {
      // console.log('showMessagesFromSelectedChannelOrUser')
      let channel = this.selectedChannel();
      let user: any = await this.supabase.auth.getUser();
      let participant: any = this.selectedUser();
      if (channel) {
        await Promise.all([
          this.getSelectedMEMBERS(channel.uuid),
          this.getMessagesFromSelectedCHANNEL(channel.uuid)
        ])
        user = null
      }
      if (!channel) {
        console.warn('Kein Channel ausgewählt – Nachrichten werden nicht angezeigt.');
        channel = null
      }

      if (participant) {

        this.members.set(null);
        console.log('user id format', user.data.user)
        await this.getMessagesFromSelectedUSER(user.data.user?.id, participant?.uuid)
      } else {
        console.warn('Kein Benutzer ausgewählt – Nachrichten werden nicht angezeigt.');
      }
    } finally {
      this.isLoading.set(false)
    }
  }

  async getMessagesFromSelectedCHANNEL(uuid: string) {
    const messages = await this.userService.getMessagesFromSelectedChannel(uuid)
    this.directChat.userChat.set(messages as any)
    await this.directChat.pullAllThreadMessages(uuid)
    // console.log('Nachrichten für den ausgewählten Channel:', messages);
  }

  async getMessagesFromSelectedUSER(author_id: string, participant_uuid: string | null) {
    // debugger;
    const messages: any = await this.userService.getMessagesFromSelectedUser(author_id, participant_uuid)
    const messages2 = messages ?? []
    this.directChat.userChat.set(messages2 ?? [] as Message[])
    await this.directChat.pullAllThreadMessages(messages2[0]?.chat_room_id)
  }



  async getSelectedMEMBERS(uuid: any | null) {
    const membersWithAvatar = await this.userService.getSelectedMembers(uuid)
    this.members.set(membersWithAvatar as any)
    return membersWithAvatar
  }


  checkIfChannelOrUserSelected() {
    debugger;
    let symbol
    if (this.devSpaceSwitch() === true && this.selectedChannel() === null && this.selectedUser() === null) {
      symbol = this.getMessageAndSwitchToMemberOrChannel()
      this.devSpcaeChange.emit(false)
      if (symbol?.memberOrChannelSymbol === '@') {
        this.sendMessageToSelectedUser()
      } else if (symbol?.memberOrChannelSymbol === '#') {
        this.sendMessageToSelectedCHANNEL(symbol?.channel)
      }
    }
    if (this.mode() === 'main' && !this.devSpaceSwitch()) {
      if (this.selectedUser()) {
        this.sendMessageToSelectedUser()
        // console.log('send message to user', this.selectedUser())
      } else if (this.selectedChannel()) {
        this.sendMessageToSelectedCHANNEL(symbol?.channel)
        // console.log('send message to channel', this.selectedChannel())
      } else {
        // console.warn('No user or channel selected')
      }
    } else if (this.mode() === 'thread') {
      // send Message to thread
      this.sendThreadMessageIntoThreadChannel()
    }
  }
  selectedUserChange = output<string | null>();
  selectedChannelChange = output<string | null>();
  devSpcaeChange = output<boolean>()
  getMessageAndSwitchToMemberOrChannel() {
    // debugger;
    let channel
    let input = document.getElementById('messageInput') as HTMLTextAreaElement;
    let inputNeutral = document.getElementById('neutralInput') as HTMLTextAreaElement;
    if (!input && !inputNeutral) return
    let message = input.value.trim()
    // input.value = ''
    let memberOrChannelSymbol = inputNeutral.value.slice(0, 1)
    let choiseFromInput = inputNeutral.value.slice(1, inputNeutral.value.length)
    // console.log('choiseFromInput', choiseFromInput)
    if (memberOrChannelSymbol === '@') {
      let member: any = this.allMembers().find(member => member.username === choiseFromInput)
      this.selectedUserChange.emit(member)
      // this.checkIfChannelOrUserSelected()
    } else if (memberOrChannelSymbol === '#') {
      let channelResult: any = this.userService.channelTable().find(channel => channel.name === choiseFromInput)
      this.selectedChannelChange.emit(channelResult)
      channel = channelResult
    }
    return { memberOrChannelSymbol, channel }
  }

  sendThreadMessageIntoThreadChannel() {
    let input = this.messageInput()?.nativeElement;
    if (!input) return
    let message = input.value
    this.directChat.pushThreadMessageToSupabase(message as any)
    input.value = ''
  }

  sendMessageToSelectedThread() {
    const input = document.getElementById('messageInput') as HTMLTextAreaElement;
    if (!input) return
    const message = input.value
    this.directChat.pushThreadMessageToSupabase(message as any)
  }

  async sendMessageToSelectedCHANNEL(channelManual: any | null) {
    const channel = this.selectedChannel();
    const data = this.userService.sendMessageToSelectedChannel(channel ?? channelManual);

  }



  async sendMessageToSelectedUser() {
    let input = document.getElementById('messageInput') as HTMLTextAreaElement;
    if (!input) return
    let message = input.value
    // debugger;
    input.value = ''
    const privateRoom = await this.checkIfUserRoomEXISTS()
    if (!privateRoom) {
      await this.createPrivateRoomAndSendMessage(message)
    } else {
      await this.selectPrivateRoomAndSendMESSAGE(privateRoom, message)
    }
  }




  async checkIfUserRoomEXISTS() {
    const participant: any = this.selectedUser();
    const privateRooms = await this.userService.checkIfUserRoomExists(participant)
    return privateRooms
  }





  async selectPrivateRoomAndSendMESSAGE(privateRoomId: string, messageText: string) {
    this.userService.selectPrivateRoomAndSendMessage(privateRoomId, messageText)


  }

  async createPrivateRoomAndSendMessage(messageText: string) {
    const currentUser = await this.supabase.auth.getUser()
    const user = this.selectedUser()
    this.userService.createPrivateRoomAndSendMessage(messageText, user)

  }

  subscribeToChanges() {

    const channels = this.supabase.channel('custom-all-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        (payload) => {
          this.showMessagesFromSelectedChannelOrUser()
          this.directChat.pullThreadMessagesForReplies()
          console.log('Change received!', payload)
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'message_reactions' },
        (payload) => {
          this.getAllReactions()
          console.log('Change received!', payload)
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        (payload) => {
          console.log('Change received!', payload)
          const profile = payload.new as Partial<ChannelMember> & { uuid: string };
          this.members.update((state: any) => {
            if (state.find((member: any) => member.user_id === profile.uuid)) {
              return state.map((member: any) => {
                if (member.user_id === profile.uuid) {
                  return { ...member, ...profile }
                }
                return member
              })
            } else {
              return [...state, profile]
            }
          }
          )
        }
      )


      .subscribe()
  }





  searchForMembersInTextField() {
    // debugger;
    let input = document.getElementById('messageInput') as HTMLTextAreaElement;
    let inputNeutral = document.getElementById('neutralInput') as HTMLTextAreaElement;
    if (!input && !inputNeutral) return
    if (input.textLength > 0) {
      let position: any = input.selectionStart ?? 0
      let before = input.value.slice(0, position)
      const coords = getCaretCoordinates(input, position)
      const match = /([@#])([\w]*)$/.exec(before);
      // console.log('match', match)

      if (match) {
        this.openTagMembersDialog()
        input.focus();

      } else {
        this.dialog.closeAll()
      }

    } else if (inputNeutral.value.length > 0) {
      let position: any = inputNeutral.selectionStart ?? 0
      let before = inputNeutral.value.slice(0, position)
      const coords = getCaretCoordinates(inputNeutral, position)
      const match = /([@#])([\w]*)$/.exec(before);
      // console.log('match on top Input', match)

      if (match) {
        this.openTagMembersDialog()
        inputNeutral.focus();

      } else {
        this.dialog.closeAll()
      }
    }
  }

  openEditMessageDialog(message: any, event: MouseEvent) {
    // debugger;
    const editMessageDiv = document.querySelectorAll('.editMessage') as NodeListOf<HTMLDivElement>;
    // console.log('editMessageDiv', editMessageDiv)
    if (!editMessageDiv.length) return;
    const target = event.target as HTMLElement;
    const messageRow = target.closest('.actionBox') as HTMLElement;
    let rightRow = messageRow.nextElementSibling as HTMLDivElement;
    rightRow?.classList.add('editMessageVisible');
    if (rightRow) {
      rightRow.classList.add('editMessageVisible');
      setTimeout(() => {
        rightRow.classList.remove('editMessageVisible');
      }, 3000);
    }

  }

  editMessage(message: any, event: MouseEvent) {
    const eventTarget = event.target as HTMLElement;
    const messageRow = eventTarget.closest('.messageWrapper') as HTMLElement;

    //anzeigen und input befüllen
    const editMessageBox: any = messageRow.querySelector('.editMessageBox') as HTMLDivElement;
    editMessageBox.style.display = 'flex';


    // input befüllen und fokus setzen
    // debugger;s
    const editinput = document.getElementById('editMessageInput') as HTMLInputElement;
    editinput.value = message
    // console.log('editinput', editinput.value)

    editinput.focus();
    //main box rechts ausblenden
    if (!editinput || !editinput || !messageRow || !editMessageBox) return;
    const target = event.target as HTMLElement;
    const closeMessageBox = target.parentElement?.parentElement?.parentElement as HTMLElement;
    closeMessageBox.style.display = 'none'; //hauptteil ausblenden
  }
  pusheditedMessageAndPush(messageId: string, event: MouseEvent) {
    // debugger;
    let target = event.target as HTMLElement;
    let next = target.parentElement?.parentElement?.parentElement as HTMLElement;
    let input = next.querySelector('#editMessageInput') as HTMLInputElement
    input.value = input.value.trim()
    if (input.value === '') {
      alert('Message cannot be empty');
      return;
    }
    this.editMessageService.pushEditedMessage(messageId, input.value.trim())
    this.showMessagesFromSelectedChannelOrUser()
    this.closeEditMessageBox(event)
  }

  closeEditMessageBox(event: MouseEvent) {
    const eventTarget = event.target as HTMLElement;
    const messageRow = eventTarget.closest('.messageWrapper') as HTMLElement;
    if (!messageRow) return;
    const editMessageBox: any = messageRow.querySelector('.editMessageBox') as HTMLDivElement;
    const profileOverviewBox: any = messageRow.querySelector('.ProfileNameMessageReactionBox') as HTMLDivElement;
    const actionBox = messageRow.querySelector('.actionBox') as HTMLDivElement;
    if (!editMessageBox || !actionBox || !profileOverviewBox) return;
    profileOverviewBox.style.transition = 'opacity 0.3s ease-in-out';
    actionBox.style.transition = 'opacity 0.3s ease-in-out';
    profileOverviewBox.style.display = 'flex';
    editMessageBox.style.display = 'none';
    actionBox.style.display = 'flex';
  }
  messageInput = viewChild<ElementRef<HTMLTextAreaElement>>('messageInput');
  addATSymbolToTextArea() {
    // console.log('textarea:', this.messageInput());
    let input = this.messageInput()?.nativeElement;
    if (!input) return
    input.value += '@'
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  }

  startThreadSessionWithSpecificMessagge(messageUUID: string) {
    this.directChat.selectedThreadId.set(messageUUID)
    this.directChat.pullThreadMessagesForReplies()
    this.openthreadsComponent.emit(true)
    // console.log('startThreadSessionWithSpecificMessagge')
  }

  closeThreadsComponent() {
    this.openthreadsComponent.emit(false)
    // console.log('closeThreadsComponent')
  }

}
