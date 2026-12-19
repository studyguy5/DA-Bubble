import { Component, Inject, ViewChild, viewChild, ElementRef, AfterViewInit, computed, inject } from '@angular/core';
import { input, effect, signal, Input } from '@angular/core';
import { User, Channel, ChannelMember, Message, ChatRoomMember, Members, CurrentUserProfile } from '../../../interfaces/interfaces';
import { Overlay, ConnectedPosition } from '@angular/cdk/overlay';
import { ChannelInfoComponent } from '../dialogs/channel-info-component/channel-info-component';
import { AddMemberToChannelComponent } from '../dialogs/add-member-to-channel-component/add-member-to-channel-component';
import { TagMembersComponent } from '../dialogs/tag-members-component/tag-members-component';
import { ProfileOverviewComponent } from '../dialogs/profile-overview-component/profile-overview-component';
import { createClient, RealtimeChannel, RealtimePostgresChangesPayload, UserResponse } from '@supabase/supabase-js';
import { environment } from '../../../../environment/environment_prod';
import { MemberOverviewComponent } from '../dialogs/member-overview-component/member-overview-component';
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
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { supabaseClient } from '../../../services/supabase.client';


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

  private dialogRef = inject(DialogRef, { optional: true });
  readonly DEFAULT_MALE_AVATAR = '/images/male_Avatar1.svg';

  @Input() selectUserFromDialog: (user: User) => void = () => { };
  @ViewChild('addMemberDiv', { static: false }) anchorDiv!: ElementRef;
  @ViewChild('tagMembersDiv', { static: false }) anchorDiv2!: ElementRef;
  @ViewChild('topInputField', { static: false }) anchorDiv3!: ElementRef;
  @ViewChild(MemberOverviewComponent) memberOverviewComponent!: MemberOverviewComponent;
  
  channel: Channel | null = null
  // filteredMembers = signal<Members[]>([])
  members = signal<ChannelMember[] | null>([])
  // twemoji = twemoji
  supabase = supabaseClient
  // supabase = createClient(environment.supabaseUrl, environment.supabasePublishKey)

  selectedUser = input<User | null>(null)
  selectedChannel = input<Channel | null>(null)

  maxAvatars = 6;
  allMembers = signal<CurrentUserProfile[]>([])
  positionStrategy?: FlexibleConnectedPositionStrategy;
  emoji = signal<Emoji[]>([])

  threadsComponent = input<any | null>(null)
  openthreadsComponent = output<boolean>()
  mode = input<'main' | 'thread'>('main')
  allMessagesForSearching = input<any[]>([])
  devSpaceSwitch = input<boolean>(false)


  onSelectSlideToLeft = output<boolean>()
  onMobileChoosen = output<boolean>()


  public directChat = inject(UserChatThreadService)
  isLoading = signal<boolean>(false)
  scrollContainer = viewChild<ElementRef<HTMLElement>>('scrollContainer');
  membersWithAvatarForDialog = signal<Members[]>([])

  constructor(
    @Inject(Dialog) private dialog: Dialog,
    private overlay: Overlay, public userService: UserService, private userReactionService: UserReactionService,
    private editMessageService: EditMessageService
  ) {
    // console.log('KLICK', this.channel?.uuid);
    afterRenderEffect(() => {
      const msgs = this.directChat.userChat()
      const element = this.scrollContainer()?.nativeElement
      // console.log('effect läuft', msgs?.length, this.scrollContainer()?.nativeElement)
      if (element) {
        element.scrollTo({ top: element.scrollHeight, behavior: 'smooth' })
      }
    })
    effect(() => {
      if (this.mode() !== 'main') return;
      this.channel = this.selectedChannel();
      const participant = this.selectedUser();
      this.isLoading.set(!!this.channel || !!participant)
      this.showMessagesFromSelectedChannelOrUser()
      this.openthreadsComponent.emit(false)
    })
    this.subscribeToChanges()
    this.getProfiles()
    this.getAllReactions()
    
  }
  private timer = 0
  ngOnInit(){
    this.timer = setInterval(() => this.animatePlaceholder(), 70);
  }

  ngOnDestroy(){
    clearInterval(this.timer)
  }

  selectSlideToLeft(choosen: boolean) {
    this.onSelectSlideToLeft.emit(choosen)
    this.onMobileChoosen.emit(choosen)
  }


  selectNextChannel() {
    const next: Channel | undefined = this.userService.channelTable().find(channel => channel.name === 'Welcome-Channel')
    if (next)
      // console.log('channel wird gewählt ==============') // Liste ist nach dem Leave bereits aktualisiert
    this.selectedChannelChange.emit(next as Channel)
  }

  count: number = 0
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
      } else {
        messageReactions.push({ emoji: reaction.emoji, anzahl: 1 });
        counts.set(reaction.message_id, messageReactions);
      }
    }
    return counts;
  })

  reactorNames(messageId: string, emoji: string, maxNames = 2): string {
    const names = this.emoji()
      .filter(r => r.message_id === messageId && r.emoji === emoji)
      .map(r => this.allMembers().find(m => m.uuid === r.user_id)?.username)
      .filter((n): n is string => !!n);
    if (names.length <= 1) return names[0] ?? '';
    if (names.length <= maxNames) return names.slice(0, -1).join(', ') + ' und ' + names.at(-1);
    return names.slice(0, maxNames).join(', ') + ' und ' + (names.length - maxNames) + ' weitere';
  }

  hiddenCount(messageId: string) {
    const list = this.countEach().get(messageId) ?? [];
    return list
      .slice(this.maxReactions())
      .reduce((sum, r) => sum + r.anzahl, 0);
  }
  

  postEmojiToSupabase(emoji: string, message_uuid: string) {
    this.userReactionService.pushReactions(emoji, message_uuid)
    // console.log('emoji wurde gepushed')
  }

  asReaction: boolean = false
  openEmojiPickerDialog(asReaction: boolean, event?: MouseEvent, message_uuid?: string) {
    const input = this.messageInput()?.nativeElement as HTMLTextAreaElement;
    let targetElement = event?.target as HTMLElement;
    const rightTextArea = targetElement.closest('.messageWrapper')?.querySelector('#editMessageInput') as HTMLTextAreaElement;
    if (!input) return
    let position = input.selectionStart ?? 0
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
    if (this.dialog.openDialogs.length > 0 && this.positionStrategy) {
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
      let ref = this.dialog.open<Emoji>(EmojiPickerComponent,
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
      ref.closed.subscribe((emoji) => {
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

  async openInfoDialog() {
    const channel = this.selectedChannel();
    if (!channel) {
      return;
    }
    let avatarUrl = await this.userService.searchingForMembers(channel)
    this.membersWithAvatarForDialog.set(avatarUrl as any)
    this.dialog.open(ChannelInfoComponent,
      {
        width: '872px',
        height: '616px',
        panelClass: 'createChannelDialog',
        data: {
          title: 'Create Channel',
          channel: channel,
          member: this.membersWithAvatarForDialog(),
          onLeft: () => this.selectNextChannel(),
        },
      }
    )
  }

  async openMemberOverviewDialog() {
    const channel = this.selectedChannel();
    let avatarUrl = await this.userService.searchingForMembers(channel as Channel)
    this.membersWithAvatarForDialog.set(avatarUrl as any)
    this.dialog.open(MemberOverviewComponent,
      {
        positionStrategy: this.overlay.position()
          .flexibleConnectedTo(this.anchorDiv)
          .withViewportMargin(10)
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
        height: 'fit-content',
        panelClass: 'memberOverviewDialog',
        data: {
          title: 'View Members',
          channel: channel,
          members: this.membersWithAvatarForDialog(),
          onSelectUser: (user: User) =>
            this.selectUserFromDialog?.(user)
        },
      }
    )
  }

  async openProfileOverview(member_uuid: string) {
    const channel = this.selectedChannel();
    let avatarUrl = channel ? await this.userService.searchingForMembers(channel) : this.allMembers()
    // let avatarUrl = await this.userService.searchingForMembers(channel)
    this.membersWithAvatarForDialog.set(avatarUrl as any)
    await this.openProfileOverviewDialog(member_uuid)
  }

  rightProfile: Members[] = []
  async openProfileOverviewDialog(member_uuid: string) {
    let memberData = this.membersWithAvatarForDialog()
    this.rightProfile = memberData
    this.dialog.open(ProfileOverviewComponent,
      {
        width: '500px',
        minHeight: '405px',
        maxHeight: '705px',
        panelClass: 'ProfileOverviewDialog',
        data: {
          title: 'add member to channel',
          channel: this.rightProfile,
          member: member_uuid,
          onSelectUser: (user: User) =>
            this.selectUserFromDialog?.(user)
        },

      }
    )
  }


  filtered: string = ''
  memberData: Pick<User, 'uuid' | 'username' | 'avatar_url'>[] = []
  // Caret-Position (Oberkante der Caret-Zeile) im Viewport; Scrollen im Feld wird abgezogen
  private getCaretPoint(el: HTMLInputElement | HTMLTextAreaElement) {
    const caret = getCaretCoordinates(el, el.selectionStart ?? 0)
    const rect = el.getBoundingClientRect()
    return {
      x: rect.left + caret.left - el.scrollLeft,
      y: rect.top + caret.top - el.scrollTop,
      lineHeight: caret.height,
    }
  }

  
  private placeholderTexts = ['schreibe eine Nachricht...', 'was steht an?', 'was gibt es neues?', 'was ist los?']
  placeholder = signal('')
  private charIndex = 0
  private textIndex = 0
  private pause = 0;
  animatePlaceholder(){
    if(this.pause > 0){this.pause--; return}
    const text = this.placeholderTexts[this.textIndex]
    this.charIndex++
    this.placeholder.set(text.substring(0, this.charIndex))
    if (this.charIndex === text.length) {
      this.pause = 60
      this.charIndex = 0
      this.textIndex = (this.textIndex + 1) % this.placeholderTexts.length
  }
}

  // 1. Wahl: Dialog-Unterkante sitzt knapp über dem Caret. Passt das nicht, erscheint er darunter.
  private tagPositions(lineHeight: number, onlyBelow: boolean): ConnectedPosition[] {
    const above: ConnectedPosition = { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 }
    const below: ConnectedPosition = { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'top', offsetY: (lineHeight * 2) + 17 }
    // oberes Suchfeld ("Neue Nachricht"): immer nach unten öffnen
    return onlyBelow ? [below] : [above, below]
  }

  async openTagMembersDialog() {
    let input = document.getElementById('messageInput') as HTMLTextAreaElement;
    let inputNeutral = document.getElementById('neutralInput') as HTMLTextAreaElement;
    if (!input && !inputNeutral) return
    const allchannels = this.userService.channelTable()
    const position1 = input.value.slice(0, input.selectionStart ?? 0)
    const position2 = inputNeutral?.value.slice(0, inputNeutral.selectionStart ?? 0) ?? ''
    const searchText = position1.length > 0 ? position1 : position2
    const atIndex = searchText.lastIndexOf('@')
    const routeIndex = searchText.lastIndexOf('#')
    const relevantPart = atIndex >= 0 ? position1.slice(atIndex + 1) : routeIndex >= 0 ? position1.slice(routeIndex + 1) : position1
    const relevantPartNeutral = atIndex >= 0 ? position1.slice(atIndex + 1) : routeIndex >= 0 ? position1.slice(routeIndex + 1) : position1
    const useDiv3 = inputNeutral?.value.length > 0
    const channel = this.selectedChannel();
    if (!useDiv3) {
      const Memberdata = await this.userService.listingMembersToTag(channel as Channel)
      this.memberData = Memberdata ?? []
    } else {
      const MemberdataGlobal = this.allMembers()
      this.memberData = MemberdataGlobal ?? []
    }
    this.filtered = relevantPart ?? relevantPartNeutral
    // this.filteredMembers.set(this.filtered)
    // Aktives Feld (oben "Neue Nachricht" oder unten Chat-Input) und Caret-Punkt im Viewport
    const el = useDiv3 ? inputNeutral : input
    if (!el) return
    const p = this.getCaretPoint(el)
    const query = useDiv3 ? relevantPartNeutral : relevantPart;
    if (this.dialog.openDialogs.length > 0 && this.positionStrategy) {
      // Dialog ist schon offen: Text aktualisieren und mit dem Caret mitwandern
      this.dialog.openDialogs[0].componentInstance.updateInputValue(query);
      this.positionStrategy.setOrigin({ x: p.x, y: p.y }).withPositions(this.tagPositions(p.lineHeight, useDiv3))
      this.positionStrategy.apply()
      return;
    } else {
      this.dialog.closeAll()
      this.positionStrategy = this.overlay.position()
        .flexibleConnectedTo({ x: p.x, y: p.y })
        .withPositions(this.tagPositions(p.lineHeight, useDiv3))
        .withViewportMargin(10)
        .withPush(true);
      this.dialog.open(TagMembersComponent,
        {
          autoFocus: '#messageInput',
          restoreFocus: true,
          positionStrategy: this.positionStrategy,
          width: '325px',
          height: 'fit-content',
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

  async openAddMemberToChannelDialog() {
    const channel = this.selectedChannel();
    let avatarUrl = await this.userService.searchingForMembers(channel as Channel)
    this.membersWithAvatarForDialog.set(avatarUrl as any)
    if (innerWidth < 900) {
      this.dialog.open(MemberOverviewComponent, {
        positionStrategy: this.overlay.position()
          .flexibleConnectedTo(this.anchorDiv)
          .withPositions([{
            originX: 'center',
            originY: 'center',
            overlayX: 'center',
            overlayY: 'center',
          }])
          .withViewportMargin(10)
          .withPush(true),
        width: '325px',
        height: 'fit-content',
        panelClass: 'addMemberMobileDialog',
        data: {
          title: 'Member Overview',
          channel: channel,
          members: this.membersWithAvatarForDialog(),
          onSelectUser: (user: User) =>
            this.selectUserFromDialog?.(user)
        },
      });
    } else {

      const channel = this.selectedChannel();
      if (!channel) {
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
            }]),
            // .withFlexibleDimensions(true)
            // .withViewportMargin(0)
            // .withPush(true),
          width: '514px',
          minHeight: '291px',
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
  }


  async getProfiles() {
    const profile = await this.userService.getProfileNames()
    this.allMembers.set(profile as any)
  }



  async showMessagesFromSelectedChannelOrUser() {
    try {
      let channel = this.selectedChannel();
      let user = (await this.supabase.auth.getUser()).data.user?.id;
      let participant = this.selectedUser();
      if (channel) {
        await Promise.all([
          this.getSelectedMEMBERS(channel.uuid),
          this.getMessagesFromSelectedCHANNEL(channel.uuid)
        ])
        
      }
      if (!channel) {
        // console.warn('Kein Channel ausgewählt – Nachrichten werden nicht angezeigt.');
        channel = null
      }
      if (participant && user) {
        this.members.set(null);
        // console.log('user id format', user.data.user)
        await this.getMessagesFromSelectedUSER(user, participant?.uuid)
      } else {
        // console.warn('Kein Benutzer ausgewählt – Nachrichten werden nicht angezeigt.');
      }
    } finally {
      this.isLoading.set(false)
    }
  }

  async getMessagesFromSelectedCHANNEL(uuid: string) {
    const messages = await this.userService.getMessagesFromSelectedChannel(uuid)
    this.directChat.userChat.set(messages as any)
    await this.directChat.pullAllThreadMessages(uuid)
  }

  async getMessagesFromSelectedUSER(author_id: string, participant_uuid: string | null) {
    const messages = await this.userService.getMessagesFromSelectedUser(author_id, participant_uuid)
    const messages2 = messages ?? []
    this.directChat.userChat.set(messages2 ?? [] as Message[])
    await this.directChat.pullAllThreadMessages(messages2[0]?.chat_room_id)
  }



  async getSelectedMEMBERS(uuid: string | null) {
    const membersWithAvatar = await this.userService.getSelectedMembers(uuid)
    this.members.set(membersWithAvatar as any)
    return membersWithAvatar
  }


  checkIfChannelOrUserSelected() {
    let symbol
    if (this.devSpaceSwitch() === true && this.selectedChannel() === null && this.selectedUser() === null) {
      symbol = this.getMessageAndSwitchToMemberOrChannel()
      this.devSpcaeChange.emit(false)
      if (symbol?.memberOrChannelSymbol === '@') {
        this.sendMessageToSelectedUser()
      } else if (symbol?.memberOrChannelSymbol === '#') {
        this.sendMessageToSelectedCHANNEL(symbol?.channel as Channel)
      }
    }
    if (this.mode() === 'main' && !this.devSpaceSwitch()) {
      if (this.selectedUser()) {
        this.sendMessageToSelectedUser()
      } else if (this.selectedChannel()) {
        this.sendMessageToSelectedCHANNEL(symbol?.channel as Channel)
      } else {
      }
    } else if (this.mode() === 'thread') {
      this.sendThreadMessageIntoThreadChannel()
    }
  }

  selectedUserChange = output<Members | null>();
  selectedChannelChange = output<Channel | null>();
  devSpcaeChange = output<boolean>()

  getMessageAndSwitchToMemberOrChannel() {
    let channel
    let input = document.getElementById('messageInput') as HTMLTextAreaElement;
    let inputNeutral = document.getElementById('neutralInput') as HTMLTextAreaElement;
    if (!input || !inputNeutral) return
    // let message = input.value.trim()
    let memberOrChannelSymbol = inputNeutral.value.slice(0, 1)
    let choiseFromInput = inputNeutral.value.slice(1, inputNeutral.value.length)
    if (memberOrChannelSymbol === '@') {
      let member = this.allMembers().find(member => member.username === choiseFromInput)
      this.selectedUserChange.emit(member ?? null)
    } else if (memberOrChannelSymbol === '#') {
      let channelResult = this.userService.channelTable().find(channel => channel.name === choiseFromInput)
      this.selectedChannelChange.emit(channelResult ?? null)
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

  async sendMessageToSelectedCHANNEL(channelManual: Channel | null) {
    const channel = this.selectedChannel();
    const data = this.userService.sendMessageToSelectedChannel(channel ?? channelManual);

  }


  // eventuell auslagern in einen service===================================================
  async sendMessageToSelectedUser() {
    let input = document.getElementById('messageInput') as HTMLTextAreaElement;
    if (!input) return
    let message = input.value
    input.value = ''
    const privateRoom = await this.checkIfUserRoomEXISTS()
    if (!privateRoom) {
      await this.createPrivateRoomAndSendMessage(message)
    } else {
      await this.selectPrivateRoomAndSendMESSAGE(privateRoom, message)
    }
  }


  async checkIfUserRoomEXISTS() {
    const participant = this.selectedUser();
    const privateRooms = await this.userService.checkIfUserRoomExists(participant)
    return privateRooms
  }


  async selectPrivateRoomAndSendMESSAGE(privateRoomId: string, messageText: string) {
    this.userService.selectPrivateRoomAndSendMessage(privateRoomId, messageText)
  }


  async createPrivateRoomAndSendMessage(messageText: string) {
    const currentUser = await this.supabase.auth.getUser()
    const user = this.selectedUser()
    this.userService.createPrivateRoomAndSendMessage(messageText, user as User)
  }
  // eventuell auslagern in einen service==========================================================
  subscribeToChanges() {

    const channels = this.supabase.channel('customb' + crypto.randomUUID() + '-all-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        (payload) => {
          this.showMessagesFromSelectedChannelOrUser()
          this.directChat.pullThreadMessagesForReplies()
          // console.log('Change received!', payload)
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'message_reactions' },
        (payload) => {
          this.getAllReactions()
          // console.log('Change received!', payload)
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        (payload) => {
          // console.log('Change received!', payload)
          const profile = payload.new as Partial<ChannelMember> & { uuid: string };
          this.members.update((state) => {
            if (!state) return state
            if (state.find((member) => member.user_id === profile.uuid)) {
              return state.map((member) => {
                if (member.user_id === profile.uuid) {
                  return { ...member, ...profile }
                }
                return member
              })
            }
            return state
          }
          )
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_room_members' },
        () => {
          const channel = this.selectedChannel();
          if (channel) this.getSelectedMEMBERS(channel.uuid);
        }
      )
      .subscribe()
  }





  searchForMembersInTextField() {
    let input = document.getElementById('messageInput') as HTMLTextAreaElement;
    let inputNeutral = document.getElementById('neutralInput') as HTMLTextAreaElement;
    if (!input && !inputNeutral) return
    if (input.textLength > 0) {
      let position = input.selectionStart ?? 0
      let before = input.value.slice(0, position)
      const coords = getCaretCoordinates(input, position)
      const match = /([@#])([\w]*)$/.exec(before);
      if (match) {
        this.openTagMembersDialog()
        input.focus();
      } else {
        this.dialog.closeAll()
      }

    } else if (inputNeutral.value.length > 0) {
      let position = inputNeutral.selectionStart ?? 0
      let before = inputNeutral.value.slice(0, position)
      const coords = getCaretCoordinates(inputNeutral, position)
      const match = /([@#])([\w]*)$/.exec(before);
      if (match) {
        this.openTagMembersDialog()
        inputNeutral.focus();
      } else {
        this.dialog.closeAll()
      }
    }
  }

  openEditMessageDialog(event: MouseEvent) {
    const editMessageDiv = document.querySelectorAll('.editMessage') as NodeListOf<HTMLDivElement>;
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

  editMessage(message: string, event: MouseEvent) {
    const eventTarget = event.target as HTMLElement;
    const messageRow = eventTarget.closest('.messageWrapper') as HTMLElement;
    const editMessageBox = messageRow.querySelector('.editMessageBox') as HTMLDivElement;
    editMessageBox.style.display = 'flex';
    const editinput = document.getElementById('editMessageInput') as HTMLInputElement;
    editinput.value = message
    editinput.focus();
    if (!editinput || !editinput || !messageRow || !editMessageBox) return;
    const target = event.target as HTMLElement;
    const closeMessageBox = target.parentElement?.parentElement?.parentElement as HTMLElement;
    closeMessageBox.style.display = 'none'; //hauptteil ausblenden
  }

  pusheditedMessageAndPush(messageId: string, event: MouseEvent) {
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
    const editMessageBox = messageRow.querySelector('.editMessageBox') as HTMLDivElement;
    const profileOverviewBox = messageRow.querySelector('.ProfileNameMessageReactionBox') as HTMLDivElement;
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
    let input = this.messageInput()?.nativeElement;
    if (!input) return
    input.value += '@'
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  }
  threadsAsDialogOrNot = output<boolean>()
  threadsMobileOpen = output<boolean>()
  threadId = output<string>()
  startThreadSessionWithSpecificMessagge(messageUUID: string) {
    this.directChat.selectedThreadId.set(messageUUID)
    this.directChat.pullThreadMessagesForReplies()
    if (innerWidth < 1500 && innerWidth > 900) {
      this.threadId.emit(messageUUID)

    } else {
      this.openthreadsComponent.emit(true)

    }
    // this.openthreadsComponent.emit(true)
    // this.threadsMobileOpen.emit(true)
  }

  closeThreadsComponent() {
    this.openthreadsComponent.emit(false)
    this.threadsMobileOpen.emit(false)
    this.directChat.selectedThreadId.set('')
    this.dialogRef?.close()
  }
}
