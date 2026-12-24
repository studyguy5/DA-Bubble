-- Trigger kurz aus, weil es beim Seeden noch keinen Ersteller gibt
alter table public.chat_rooms disable trigger on_chat_room_created;

insert into public.chat_rooms (name, description, message_type)
values ('Welcome-Channel', 'Willkommen bei DABubble!', 'channel');

alter table public.chat_rooms enable trigger on_chat_room_created;