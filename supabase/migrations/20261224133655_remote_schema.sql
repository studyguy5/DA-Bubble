SET local check_function_bodies = off;

CREATE EXTENSION "pg_cron";

CREATE TABLE "public"."chat_room_members" (
  "user_id"      uuid                     NOT NULL,
  "chat_room_id" uuid,
  "created_at"   timestamp with time zone NOT NULL DEFAULT now(),
  "role"         text                     DEFAULT '""'::text,
  "joined_at"    time with time zone,
  "last_read_at" time with time zone,
  "muted_until"  time with time zone,
  "id"           uuid                     NOT NULL DEFAULT gen_random_uuid(),
  CONSTRAINT "chat_room_members_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."chat_room_members"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."chat_rooms" (
  "uuid"         uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "created_at"   timestamp with time zone NOT NULL DEFAULT now(),
  "message_type" text                     DEFAULT '""'::text,
  "name"         text                     DEFAULT '""'::text,
  "description"  text                     DEFAULT '""'::text,
  CONSTRAINT "chat_rooms_pkey" PRIMARY KEY (uuid),
  "created_by"   uuid                     DEFAULT auth.uid()
);

ALTER TABLE "public"."chat_rooms"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."message_reactions" (
  "message_id" uuid                     NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "emoji"      text                     NOT NULL DEFAULT '""'::text,
  "user_id"    uuid                     NOT NULL DEFAULT auth.uid(),
  CONSTRAINT "message_reactions_pkey" PRIMARY KEY (message_id, user_id, emoji)
);

ALTER TABLE "public"."message_reactions"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."messages" (
  "uuid"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "created_at"        timestamp with time zone NOT NULL DEFAULT now(),
  "chat_room_id"      uuid,
  "author_id"         uuid,
  "content"           text                     DEFAULT '""'::text,
  "edited_at"         time with time zone,
  "deleted_at"        time with time zone,
  "parent_message_id" uuid,
  CONSTRAINT "messages_pkey" PRIMARY KEY (uuid)
);

ALTER TABLE "public"."messages"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."profiles" (
  "uuid"            uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  "username"        text                     DEFAULT 'null'::text,
  "avatar_url"      text                     DEFAULT 'null'::text,
  "email"           text,
  "activity_status" boolean                  NOT NULL DEFAULT false,
  CONSTRAINT "profiles_pkey" PRIMARY KEY (uuid)
);

ALTER TABLE "public"."profiles"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."user_presence" (
  "created_at"   timestamp with time zone NOT NULL DEFAULT now(),
  "status"       text,
  "last_seen_at" time with time zone      DEFAULT now(),
  "user_id"      uuid
);

ALTER TABLE "public"."user_presence"
  ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.add_creator_as_chat_room_owner()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  insert into public.chat_room_members (
    user_id,
    chat_room_id,
    role,
    joined_at
  )
  values (
    new.created_by,
    new.uuid,
    'owner',
    now()
  );

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  insert into public.profiles (uuid, username, avatar_url, email)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url',
    new.email
  );
  return new;
end;
$function$;

ALTER TABLE "public"."chat_room_members"
  ADD CONSTRAINT "chat_room_members_chat_room_id_fkey" FOREIGN KEY (chat_room_id) REFERENCES public.chat_rooms(uuid) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE "public"."messages"
  ADD CONSTRAINT "messages_chat_room_id_fkey" FOREIGN KEY (chat_room_id) REFERENCES public.chat_rooms(uuid) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE "public"."message_reactions"
  ADD CONSTRAINT "message_reactions_message_id_fkey" FOREIGN KEY (message_id) REFERENCES public.messages(uuid) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE "public"."messages"
  ADD CONSTRAINT "messages_parent_message_id_fkey" FOREIGN KEY (parent_message_id) REFERENCES public.messages(uuid) ON DELETE CASCADE;

ALTER TABLE "public"."chat_room_members"
  ADD CONSTRAINT "chat_room_members_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.profiles(uuid) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE "public"."messages"
  ADD CONSTRAINT "messages_author_id_fkey" FOREIGN KEY (author_id) REFERENCES public.profiles(uuid) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE "public"."profiles"
  ADD CONSTRAINT "profiles_uuid_fkey" FOREIGN KEY (uuid) REFERENCES auth.users(id) ON UPDATE CASCADE ON DELETE CASCADE;

CREATE INDEX messages_parent_message_id_created_at_idx ON public.messages USING btree (parent_message_id, created_at);

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER on_chat_room_created
  AFTER INSERT ON public.chat_rooms
  FOR EACH ROW
  EXECUTE FUNCTION public.add_creator_as_chat_room_owner();

CREATE POLICY "chat_members Policy" ON "public"."chat_room_members"
  FOR ALL
  TO PUBLIC
  USING (true)
  WITH CHECK (true);

CREATE POLICY "chatroom Policy" ON "public"."chat_rooms"
  FOR ALL
  TO PUBLIC
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Reactions Policy" ON "public"."message_reactions"
  FOR ALL
  TO PUBLIC
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Chat Message Policy" ON "public"."messages"
  FOR ALL
  TO PUBLIC
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Profile Policy" ON "public"."profiles"
  FOR ALL
  TO PUBLIC
  USING (true)
  WITH CHECK (true);

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."chat_room_members";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."chat_rooms";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."message_reactions";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."messages";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."profiles";

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."user_presence";

COMMENT ON COLUMN "public"."user_presence"."user_id" IS 'user presence and on/offline status';

COMMENT ON EXTENSION "pg_cron" IS 'Job scheduler for PostgreSQL';

COMMENT ON TABLE "public"."chat_room_members" IS 'all members of a chat room';

COMMENT ON TABLE "public"."message_reactions" IS 'alle reactions to messages';

COMMENT ON TABLE "public"."messages" IS 'all messages sorted by chatrooms';

COMMENT ON TABLE "public"."profiles" IS 'name, avatar and display name of user';

GRANT EXECUTE ON FUNCTION "public"."add_creator_as_chat_room_owner"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."add_creator_as_chat_room_owner"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."add_creator_as_chat_room_owner"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."add_creator_as_chat_room_owner"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."handle_new_user"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."chat_room_members" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."chat_room_members" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."chat_room_members" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."chat_room_members" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."chat_rooms" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."chat_rooms" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."chat_rooms" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."chat_rooms" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."message_reactions" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."message_reactions" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."message_reactions" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."message_reactions" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."messages" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."messages" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."messages" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."messages" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."profiles" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."user_presence" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."user_presence" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."user_presence" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."user_presence" TO "service_role";

SELECT cron.schedule_in_database('delete-old-guests', '0 3 * * *', '
    delete from auth.users
    where is_anonymous is true
      and created_at < now() - interval ''1 day''
  ', 'postgres', NULL, true);

ALTER TABLE "public"."chat_rooms"
  ADD CONSTRAINT "chat_rooms_created_by_fkey" FOREIGN KEY (created_by) REFERENCES public.profiles(uuid) ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE "public"."message_reactions"
  ADD CONSTRAINT "message_reactions_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.profiles(uuid) ON UPDATE CASCADE ON DELETE CASCADE;

