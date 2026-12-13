export interface User {
    uuid: string;
    id: string;
    username: string;
    activity_status: boolean;
    avatar_url: string;
    gender: string;
}

export interface Message {
    uuid: string;
    chat_room_id: string;
    author_id: string;
    content: string;
    created_at: string;
    parent_message_id: string | null;
}

// export interface ThreadMessage {
//     uuid: string;
//     chat_room_id: string;
//     author_id: string;
//     content: string;
//     created_at: string;
// }

export interface ChatRoomMember {
    user_id: any;
    uuid: string;
    chat_room_id: string;
}

export interface Members {
    username: string;
    uuid: string;
    activity_status: boolean;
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
}