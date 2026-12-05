import { useState } from "react";
import { ChatRoom } from "@/components/ChatRoom";
import { Body, Button, Loading, Screen } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useChatMessages, type ChatMessage } from "@/lib/chatMessages";
import { photoColumns, photoFolder, type SentPhoto } from "@/lib/chatImages";
import { useGroup } from "@/lib/group";
import { supabase } from "@/lib/supabase";

const COLUMNS = "id, profile_id, body, image_path, image_width, image_height, created_at";

// Group chat: RLS limits reads to current members of this group (minus men he has
// blocked), and Realtime applies the same policy to live updates.
export default function Chat() {
  const { state: auth } = useAuth();
  const { state } = useGroup();
  const group = state.status === "ready" ? state.group : null;
  const me = auth.status === "ready" ? auth.session.user.id : null;
  const ministryId = auth.status === "ready" ? auth.membership.ministryId : null;
  const { messages, error, reload, add, remove } = useChatMessages<ChatMessage>("group_messages", "group_id", group?.groupId ?? null, COLUMNS);
  const [draft, setDraft] = useState("");

  if (error && messages === null)
    return (
      <Screen>
        <Body>Could not load your group chat. Check your connection.</Body>
        <Button title="Try again" onPress={() => void reload()} />
      </Screen>
    );
  if (!group || !me || !ministryId || messages === null) return <Loading />;

  const names = new Map(group.roster.map((m) => [m.profileId, m.fullName]));

  async function send(body: string, photo: SentPhoto | null) {
    if (!group || !me || !ministryId) return "Not signed in.";
    const { data, error: err } = await supabase
      .from("group_messages")
      .insert({ ministry_id: ministryId, group_id: group.groupId, profile_id: me, body, ...photoColumns(photo) })
      .select(COLUMNS)
      .single();
    if (err) return err.message;
    add(data);
    return null;
  }

  return (
    <ChatRoom
      messages={messages}
      me={me}
      ministryId={ministryId}
      author={(id) => {
        const name = names.get(id);
        return name ? { name } : undefined;
      }}
      reactions={{ table: "group_message_reactions", column: "group_id", value: group.groupId }}
      reportType="group_message"
      photoFolder={photoFolder(ministryId, "group", group.groupId, me)}
      emptyText="No messages yet. Say hello to your brothers."
      placeholder="Message your group"
      draft={draft}
      onDraftChange={setDraft}
      onSend={send}
      onDelete={(id) => void remove(id)}
      onBlocked={() => void reload()}
    />
  );
}
