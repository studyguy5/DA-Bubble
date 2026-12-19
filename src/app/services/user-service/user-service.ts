import { Injectable, signal, OnInit, WritableSignal } from '@angular/core';
import { User, Channel, Members, ProfileInfos, CurrentUserProfile, Message } from '../../interfaces/interfaces';
import { createClient, RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { environment } from '../../../../src/environment/environment_prod';
import { effect } from '@angular/core';
import { supabaseClient } from '../supabase.client';

@Injectable({
  providedIn: 'root',
})
export class UserService {

  supabase = supabaseClient
  // supabase = createClient(environment.supabaseUrl, environment.supabasePublishKey)
  userTable = signal<User[]>([])
  channelTable = signal<Channel[]>([])
  currentUser = signal<CurrentUserProfile | null>(null);
  constructor() {
    this.switchActivityStatus();
    this.startOnline_Offline_Status_listener()
    effect(() => {

      this.getAllUsers()
      this.getAllChannels()
    })
    this.getCurrentSignedInUser()

    this.subscribeToChanges()
    this.currenTUser()
  }

  ownMessage: WritableSignal<string> = signal<string>('')
  async currenTUser(): Promise<any> {
    let myself = await this.supabase.auth.getUser();
    if (myself.data?.user?.id) {
      this.ownMessage.set(myself.data?.user?.id)
      // console.log('currentUser', this.ownMessage)

    }
    return this.ownMessage()
  }

  async memberListHelperFunction(channel: Channel) {
    // let uuid = this.channel.uuid
    // console.log('channel in Service=============', channel)
    const { data, error } = await this.supabase
      .from('chat_room_members')
      .select('user_id, chat_room_id')
      .eq('chat_room_id', channel.uuid)
    if (!data || error) return
    return data ?? []
  }

  async searchingForMembers(channel: Channel) {
    const data = await this.memberListHelperFunction(channel)
    let memberIds = data?.map((item) => item.user_id)
    const { data: avatarUrl, error: avatarError } = await this.supabase
      .from('profiles')
      .select('avatar_url, username, uuid, activity_status, email')
      .in('uuid', memberIds as any)
      .order('username', { ascending: true })

    if (!avatarUrl || avatarError) return
    return avatarUrl
  }

  async listingMembersToTag(channel: Channel) {
    if (channel !== null) {
      const data = await this.memberListHelperFunction(channel)
      let memberIds = data?.map((item) => item.user_id)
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
      if (!avatarUrl || avatarError) return
      return avatarUrl
    }

  }

  subscribeToChanges() {
    const channels = this.supabase.channel('all-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        (payload: RealtimePostgresChangesPayload<CurrentUserProfile>) => {
          this.getAllUsers()
          if (payload.eventType === 'DELETE') return;
          const update = payload.new;
          const me = this.currentUser();
          if (me && update?.uuid === me.uuid) {
            this.currentUser.update((state) =>
              state
                ? { ...state, avatar_url: payload.new.avatar_url,
                   activity_status: payload.new.activity_status }
                : state
            );
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*', schema: 'public', table: 'chat_rooms',
          filter: `message_type=eq.channel`
        },
        (payload) => {
          this.getAllChannels()
          // console.log('Change received!', payload)
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_room_members' },
        () => this.getAllChannels()
      )
      .subscribe()
  }

  logoutService() {
    // debugger
    this.supabase.auth.signOut()

  }

  async getAllUsers() {
    let { data: Userprofile, error } = await this.supabase
      .from('profiles')
      .select('*')
    if (!Userprofile || error) return
    this.userTable.set(Userprofile)
    // console.log('Data from supabase:', Userprofile)
    return Userprofile
  }

  async getAllChannels() {

    let userId = await this.supabase.auth.getUser();
    const { data, error } = await this.supabase
      .from('chat_room_members')
      .select('role, chat_rooms!inner(uuid, name, description, message_type, created_by, created_at)')
      .in('role', ['owner', 'member'])
      .eq('user_id', userId.data.user?.id)
      .eq('chat_rooms.message_type', 'channel');
    let names = data?.map((item) => item.chat_rooms)

    // console.log('Data channel:======================', names)
    if (!data || error) return
    this.channelTable.set(names as any)
  }

  async getWelcomeChannelId() {
    const { data: welcome } = await this.supabase
      .from('chat_rooms')
      .select('uuid, name, description, message_type, created_by, created_at')
      .eq('name', 'Welcome-Channel')
      .eq('message_type', 'channel')
      .maybeSingle();
    if (!welcome) return;

    return welcome
  }

  async getCurrentSignedInUserIDAndCheckMembership() {
    const { data, error: userError } = await this.supabase.auth.getUser();
    if (!data || userError) return
    let isPartOfWelcomeChannel = await this.checkIfCurrentUserIsPartOfWelcomeChannel(data.user as any)
    return isPartOfWelcomeChannel
  }

  async getCurrentSignedInUser() {
    const { data: { user }, error: userError } = await this.supabase.auth.getUser();
    // console.log('user', user)
    if (!user || userError) return


    const { data: profiles, error } = await this.supabase
      .from('profiles')
      .select('username, avatar_url, activity_status, uuid')
      .eq('uuid', user?.id);
    // console.log('profile Info from supabase', profiles)
    if (!profiles || error) return
    return profiles[0];
  }

  async checkIfCurrentUserIsPartOfWelcomeChannel(user: User) {
    const { data, error } = await this.supabase
      .from('chat_rooms')
      .select('uuid, name, chat_room_members!inner(user_id)')
      .eq('name', 'Welcome-Channel')
      .eq('chat_room_members.user_id', user.id)
      .maybeSingle()

    if (!data || error) return false;
    return true

  }

  selectUserInProfileOverview(user: User) {
    // console.log('selected user in profile overview', user)
    this.userTable.set([user])
  }

  async getProfileNames() {
    // debugger
    const uuid = await this.supabase.auth.getUser();
    const { data: ProfileNames, error } = await this.supabase
      .from('profiles')
      .select('username, uuid, avatar_url, activity_status')

    if (!ProfileNames || error) return
      
      // console.log('error from ProfileNames', error)
    // console.log('ProfileNames for Messages', ProfileNames)
    // this.allMembers.set(ProfileNames as any)
    return ProfileNames
  }

  async switchActivityStatus() {
    const user = await this.supabase.auth?.getUser();
    if (!user.data.user) return
    const realUser = user.data.user
    // console.log('realuser', realUser)

    if (document.hidden || !document.hasFocus()) {

      const { data, error } = await this.supabase
        .from('profiles')
        .update({ activity_status: false })
        .eq('uuid', realUser?.id)
    } else {
      const { data, error } = await this.supabase
        .from('profiles')
        .update({ activity_status: true })
        .eq('uuid', realUser?.id)
    }
  }

  startOnline_Offline_Status_listener() {
    const updateStatus = () => void this.switchActivityStatus();
    document.addEventListener('visibilitychange', updateStatus);
    window.addEventListener('focus', updateStatus);
    window.addEventListener('blur', updateStatus);

    this.supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
        setTimeout(updateStatus, 0); // nicht direkt im Callback awaiten
      }
    });
  }

  async getMessagesFromSelectedChannel(uuid: string) {
    // debugger;
    const { data, error } = await this.supabase
      .from('messages')
      .select('*, replies:messages!parent_message_id(count)')
      .eq('chat_room_id', uuid)
      .is('parent_message_id', null)
      .order('created_at', { ascending: true })
    if (!data || error) {
      // console.error('Fehler beim Abrufen der Channel Nachrichten:', error);
      return;
    }
    // console.log('Nachrichten für den ausgewählten Channel:', data);
    return data
  }
  chat_room_id: string[] = []
  messages: Message[] = []
  async getMessagesFromSelectedUser(author_id: string, participant_uuid: string | null) {
    // debugger;
    const { data: roomA, error: error } = await this.supabase
      .from('chat_room_members')
      .select('*')
      .eq('user_id', author_id) // zeilen mit meinem uuid

      .order('created_at', { ascending: true })
    if (!roomA || error) {
      console.error('Fehler beim Laden der Private Chat-Rooms:', error);
    }

    const { data: roomB, error: roomsBError } = await this.supabase
      .from('chat_room_members')
      .select('chat_room_id')
      .eq('user_id', participant_uuid); // zeilen mit dem anderen uuid
    if (!roomB || roomsBError) console.log('roomsBError', roomB)



    const roomId = roomA
      ?.map(room => room.chat_room_id)
      .filter(id => roomB?.some(room => room.chat_room_id === id)); // die gemeinsamen chat_room_ids
    if (!roomId || roomId.length === 0) {
      // console.log('roomId456', roomId)
      return
    }

    this.chat_room_id = roomId
    const { data: chatRoom, error: roomIdError } = await this.supabase
      .from('chat_rooms')
      .select('*')
      .in('uuid', this.chat_room_id)
      .eq('message_type', 'private') // in chat_rooms die private chat_rooms finden
    // console.log('chatRoom', chatRoom)
    if (roomIdError) {
      // console.log('roomIdError', roomIdError)
    }


    let uuid = chatRoom?.map((item) => item.uuid) //die ids der private chat_rooms
    const { data: messages, error: messagesError } = await this.supabase
      .from('messages')
      .select('*, replies:messages!parent_message_id(count)')
      .in('chat_room_id', uuid as string[])
      .is('parent_message_id', null)
      .order('created_at', { ascending: true })
    if (!messages || messagesError) {
      console.error('Fehler beim Laden der Nachrichten:', messagesError);
    }
    // console.log('Nachrichten:', messages);
    this.messages = messages ?? []

    return this.messages ?? []
  }

  async getSelectedMembers(uuid: string | null) {
    // let member = this.members()

    if (!uuid) {
      return
    }

    const { data: members, error } = await this.supabase
      .from('chat_room_members')
      .select('user_id, chat_room_id')
      .eq('chat_room_id', uuid);
    let memberIds = members?.map((item) => item.user_id)

    if (!members || error) console.log('error', error)

    const { data: avatarUrl, error: avatarError } = await this.supabase
      .from('profiles')
      .select('avatar_url, uuid')
      .in('uuid', memberIds as any);
    let membersWithAvatar = members?.map((item) => {
      return {
        ...item,
        avatar_url: avatarUrl?.find((avatar) => avatar.uuid == item.user_id)?.avatar_url
      }
    })
    // console.table('membersWithAvatar', membersWithAvatar)
    // this.members.set(membersWithAvatar as any)

    if (!avatarUrl || avatarError) return
    return membersWithAvatar
  }

  async sendMessageToSelectedChannel(channel: Channel | null) {
    // const channel = this.selectedChannel();
    const user = await this.supabase.auth.getUser();
    if (channel) {
      let input = document.getElementById('messageInput') as HTMLTextAreaElement;
      // console.log('input wurde geholt ?=====================', input)
      if (!input) return
      let message = input.value
      // console.log('send message', message)
      if (!message) return
      const { data, error } = await this.supabase
        .from('messages')
        .insert({
          chat_room_id: channel.uuid,
          author_id: user.data.user?.id,
          content: message.trim(),

        })
      input.value = ''
      // console.log('uuid', user.data.user?.id)
      if (!data || error) return
    }

  }


  async checkIfUserRoomExists(participant: { uuid: string } | null): Promise<string | null> {
    const { data: { user } } = await this.supabase.auth.getUser();
    if (!user || !participant) return null;

    const { data: members, error } = await this.supabase
      .from('chat_room_members')
      .select('chat_room_id, user_id')
      .in('user_id', [user.id, participant.uuid]); // ich oder der andere
    if (error) { console.error(error); return null; }

    const mine = new Set(members.filter(m => m.user_id === user.id).map(m => m.chat_room_id)); // auf meine Räume filtern
    const shared = members
      .filter(m => m.user_id === participant.uuid && mine.has(m.chat_room_id))
      .map(m => m.chat_room_id); // gemeinsame Räume finden
    if (shared.length === 0) return null;

    const { data: rooms, error: roomError } = await this.supabase
      .from('chat_rooms')
      .select('uuid')
      .eq('message_type', 'private')
      .in('uuid', shared)
      .order('created_at', { ascending: true })
      .limit(1);
    if (roomError) { console.error(roomError); return null; }

    return rooms[0]?.uuid ?? null;
  }


  async selectPrivateRoomAndSendMessage(privateRoomId: string, messageText: string) {
    // const user = this.selectedUser();
    const { data: currentUser, error: userError } = await this.supabase.auth.getUser();
    if (userError) {
      // console.error('Fehler beim Abrufen des aktuellen Benutzers:', userError);
      return;
    }

    const { data: newMessage, error: messageError } = await this.supabase
      .from('messages')
      .insert({
        chat_room_id: privateRoomId,
        author_id: currentUser.user?.id,
        content: messageText.trim(),
      })
      .select('uuid, chat_room_id, author_id, content, created_at')
      .single();

    if (messageError) {
      console.error('Message konnte nicht erstellt werden:', messageError);
      return;
    }
    // console.log('Neue Nachricht:', newMessage);

  }


  async createPrivateRoomAndSendMessage(messageText: string, user: User) {

    const currentUser = await this.supabase.auth.getUser()
    const { data: newRoom, error: createRoomError } = await this.supabase
      .from('chat_rooms')
      .insert({
        message_type: 'private',
        created_by: currentUser.data.user?.id
      })
      .select('uuid')
      .single();
    if (!newRoom || createRoomError) throw new Error('Failed to create a new private room');
    const privateRoomId = newRoom.uuid;
    // const user = this.selectedUser() as any;
    if (!user) throw new Error('No user selected for private message');

    // Add both users to the new private room
    const { error: memberError } = await this.supabase.from('chat_room_members').insert([
      { chat_room_id: privateRoomId, user_id: currentUser.data.user?.id, role: 'owner' },
      { chat_room_id: privateRoomId, user_id: user?.uuid, role: 'member' }
    ]);
    if (memberError) {
      throw new Error('Failed to add members to the private room: ' + memberError.message);
    }
    const { error: messageError } = await this.supabase
      .from('messages')
      .insert({
        chat_room_id: newRoom.uuid,
        author_id: currentUser.data.user?.id,
        content: messageText.trim(),
      });

    if (messageError) {
      throw new Error('Failed to send message: ' + messageError.message);
    }
  }


  async inviteUserToWelcomeChannel(channel_id: string) {
    const user = await this.supabase.auth.getUser()
    const { data, error } = await this.supabase
      .from('chat_room_members')
      .insert({
        chat_room_id: channel_id,
        user_id: user.data.user?.id,
        role: 'member'

      })
  }


}
