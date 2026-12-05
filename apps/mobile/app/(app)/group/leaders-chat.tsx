import { useState } from "react";
import { ChatRoom } from "@/components/ChatRoom";
import { Body, Button, Loading, Screen } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { photoColumns, photoFolder, type SentPhoto } from "@/lib/chatImages";
import { useChatMessages, type ChatMessage } from "@/lib/chatMessages";
import { useMinistryPeople } from "@/lib/ministryChat";
import { supabase } from "@/lib/supabase";

const COLUMNS = "id, profile_id, body, image_path, image_width, image_height, created_at";

// Leaders chat: every current co-leader, leader, and admin of the ministry (RLS,
// fn_is_leader), minus men he has blocked. A post pushes the other leaders.
export default function LeadersChat() {
  const { state: auth } = useAuth();
  const me = auth.status === "ready" ? auth.session.user.id : null;
  const ministryId = auth.status === "ready" ? auth.membership.ministryId : null;
  const { messages, error, reload, add, remove } = useChatMessages<ChatMessage>("leader_messages", "ministry_id", ministryId, COLUMNS);
  const { people, reload: reloadPeople } = useMinistryPeople(ministryId, messages);
  const [draft, setDraft] = useState("");

  if (error && messages === null)
    return (
      <Screen>
        <Body>Could not load the leaders chat. Check your connection.</Body>
        <Button title="Try again" onPress={() => void reload()} />
      </Screen>
    );
  if (!me || !ministryId || messages === null) return <Loading />;

  async function send(body: string, photo: SentPhoto | null) {
    if (!me || !ministryId) return "Not signed in.";
    const { data, error: err } = await supabase
      .from("leader_messages")
      .insert({ ministry_id: ministryId, profile_id: me, body, ...photoColumns(photo) })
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
      author={(id) => people.get(id)}
      reactions={{ table: "leader_message_reactions", column: "ministry_id", value: ministryId }}
      reportType="leader_message"
      photoFolder={photoFolder(ministryId, "leaders", ministryId, me)}
      emptyText="No messages yet. Only leaders, co-leaders, and admins see this chat."
      placeholder="Message the leaders"
      draft={draft}
      onDraftChange={setDraft}
      onSend={send}
      onDelete={(id) => void remove(id)}
      onBlocked={() => void Promise.all([reload(), reloadPeople()])}
    />
  );
}
