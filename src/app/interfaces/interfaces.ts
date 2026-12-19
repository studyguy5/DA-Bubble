export interface User {
    uuid: string;
    id: string;
    username: string;
    activity_status: boolean;
    avatar_url: string;
    gender: string;
    email: string;
}

export interface Message {
    uuid: string;
    chat_room_id: string;
    author_id: string;
    content: string;
    created_at: string;
    parent_message_id: string | null;
}

export interface DialogMember extends ProfileInfos {
  uuid: string;
  ownInfos: ProfileInfos[];
//   email: string;
}
export interface MessageWithRoomType extends Message {
    chat_rooms: Pick<Channel, 'message_type'>;
}
// export interface ThreadMessage {
//     uuid: string;
//     chat_room_id: string;
//     author_id: string;
//     content: string;
//     created_at: string;
// }

export type CurrentUserProfile = Pick<User, 'uuid' | 'username' | 'avatar_url' | 'activity_status'>;
export interface ChatRoomMember {
    user_id: string;
    uuid: string;
    chat_room_id: string;
}

export interface Members {
    username: string;
    uuid: string;
    activity_status: boolean;
    avatar_url: string;
}

export interface Channel {
    uuid: string;
    created_at: string;
    message_type: string;
    name: string;
    description: string;
    created_by: string;
}

export interface ProfileInfos {
    username: string;
    avatar_url: string;
    activity_status: boolean;
    email: string;
}

export interface ChannelMember {
  user_id: string;
  chat_room_id: string;
  avatar_url: string;
}

export interface Emoji {
user_id: string;
  emoji: string;
  message_id: string
  unicode: string
}