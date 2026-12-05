import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChatPhoto, PhotoViewer } from "@/components/ChatRoom";
import { Linkify } from "@/components/Linkify";
import { REACTION_ROOM, ReactionRow } from "@/components/Reactions";
import { useAuth } from "@/lib/auth";
import { photoSize, useSignedPhotos } from "@/lib/chatImages";
import { Loading, useColors } from "@/components/ui";
import { useOverseenGroup } from "@/lib/oversee";
import { timeAgo } from "@/lib/pray";
import { useReactions } from "@/lib/reactions";
import { supabase } from "@/lib/supabase";

type Message = {
  id: string;
  profile_id: string;
  body: string;
  image_path: string | null;
  image_width: number | null;
  image_height: number | null;
  created_at: string;
};

// An overseer reads a group's chat (0020). Read only: there is no composer, and the
// database refuses a post from anyone not in the group.
export default function OverseeChat() {
  const c = useColors();
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { state } = useOverseenGroup(groupId);
  const [messages, setMessages] = useState<Message[] | null>(null);
  const { state: auth } = useAuth();
  const me = auth.status === "ready" ? auth.session.user.id : "";
  // Read only: overseers see reactions but cannot add one (0021).
  const { byMessage } = useReactions(
    { table: "group_message_reactions", column: "group_id", value: groupId ?? null },
    messages?.map((m) => m.id) ?? [],
    me || null,
  );
  // Overseers see a group's photos as they see its chat (signed off 2026-12-04).
  const photoUrl = useSignedPhotos((messages ?? []).map((m) => m.image_path).filter((p): p is string => !!p));
  const [viewing, setViewing] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void supabase
      .from("group_messages")
      .select("id, profile_id, body, image_path, image_width, image_height, created_at")
      .eq("group_id", groupId)
      .order("created_at", { ascending: false })
      .limit(100)
      .then(({ data }) => live && setMessages(data ?? []));
    const channel = supabase
      .channel(`oversee-chat-${groupId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "group_messages", filter: `group_id=eq.${groupId}` }, (payload) => {
        const m = payload.new as Message;
        setMessages((prev) => (prev?.some((x) => x.id === m.id) ? prev : [m, ...(prev ?? [])]));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "group_messages" }, (payload) =>
        setMessages((prev) => prev?.filter((x) => x.id !== (payload.old as { id: string }).id) ?? null))
      .subscribe();
    return () => {
      live = false;
      void supabase.removeChannel(channel);
    };
  }, [groupId]);

  if (state.status === "loading" || messages === null) return <Loading />;
  const names = new Map(state.status === "ready" ? state.group.roster.map((m) => [m.profileId, m.fullName]) : []);

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: c.bg }]} edges={["left", "right", "bottom"]}>
      <FlatList
        style={styles.flex}
        inverted
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={{ color: c.muted, textAlign: "center" }}>No messages yet.</Text>}
        renderItem={({ item: m }) => (
          <View style={styles.item}>
          <View style={[styles.bubble, { backgroundColor: c.field, borderColor: c.border },
            !!byMessage.get(m.id)?.length && { paddingBottom: 10 + REACTION_ROOM }]}>
            <Text style={{ color: c.accent, fontWeight: "700", fontSize: 13 }}>{names.get(m.profile_id) ?? "Former member"}</Text>
            {m.image_path ? <ChatPhoto path={m.image_path} url={photoUrl(m.image_path)} size={photoSize(m.image_width, m.image_height)} onOpen={setViewing} /> : null}
            {m.body.trim() ? <Text style={{ color: c.text, fontSize: 16, lineHeight: 21 }}><Linkify text={m.body} /></Text> : null}
            <Text style={{ color: c.muted, fontSize: 11, alignSelf: "flex-end" }}>{timeAgo(new Date(m.created_at))}</Text>
          </View>
          <ReactionRow reactions={byMessage.get(m.id)} me={me} names={(id) => names.get(id)} overlap />
          </View>
        )}
      />
      <PhotoViewer url={viewing} onClose={() => setViewing(null)} />
      <View style={[styles.footer, { borderTopColor: c.border }]}>
        <Text style={{ color: c.muted, fontSize: 13, textAlign: "center" }}>You are reading as an overseer. Only the men in this group can post.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: 12, gap: 8 },
  item: { maxWidth: "90%", gap: 4, alignSelf: "flex-start" },
  bubble: { borderRadius: 14, padding: 10, gap: 4, borderWidth: 1, alignSelf: "flex-start" },
  footer: { padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
