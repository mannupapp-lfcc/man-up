import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ChatRoom } from "@/components/ChatRoom";
import { Linkify } from "@/components/Linkify";
import { Body, Button, Loading, Screen, useColors } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { photoFolder, type SentPhoto } from "@/lib/chatImages";
import { useMinistryChat, type MinistryMessage, type Person } from "@/lib/ministryChat";

// The "@name" he is typing at the end of the draft, if any.
const TAG_QUERY = /(^|\s)@([^@\n]{0,30})$/;

// Ministry chat: every man in the ministry. Type @ to tag a brother; a tag alerts
// him; leaders can use @everyone to alert the ministry.
export default function MinistryChat() {
  const c = useColors();
  const { state: auth } = useAuth();
  const { messages, people, error, reload, send, remove } = useMinistryChat();
  const me = auth.status === "ready" ? auth.session.user.id : null;
  const ministryId = auth.status === "ready" ? auth.membership.ministryId : null;
  const canMentionEveryone = auth.status === "ready" && auth.membership.role !== "member";
  const [draft, setDraft] = useState("");
  const [tagged, setTagged] = useState<Map<string, string>>(new Map());

  if (error && messages === null)
    return (
      <Screen>
        <Body>Could not load the ministry chat. Check your connection.</Body>
        <Button title="Try again" onPress={() => void reload()} />
      </Screen>
    );
  if (!me || !ministryId || messages === null) return <Loading />;

  const query = TAG_QUERY.exec(draft)?.[2]?.toLowerCase();
  const showEveryone = canMentionEveryone && query !== undefined && "everyone".startsWith(query) && query !== "everyone";
  const suggestions =
    query === undefined
      ? []
      : [...people.entries()]
          .filter(([id, p]) => id !== me && p.name.toLowerCase().includes(query) && !draft.endsWith(`@${p.name}`))
          .slice(0, 5);

  function pick(id: string, name: string) {
    setDraft((d) => d.replace(/@([^@\n]{0,30})$/, `@${name} `));
    setTagged((t) => new Map(t).set(id, name));
  }

  async function onSend(body: string, photo: SentPhoto | null) {
    if (/(^|[^\p{L}\p{N}_@])@everyone([^\p{L}\p{N}_]|$)/iu.test(body) && !canMentionEveryone) {
      return "Only admins and leaders can use @everyone.";
    }
    // Keep only tags whose @name is still in the text.
    const mentions = [...tagged].filter(([, name]) => body.includes(`@${name}`)).map(([id]) => id);
    const err = await send(body, mentions, photo);
    if (!err) setTagged(new Map());
    return err;
  }

  return (
    <ChatRoom
      messages={messages}
      me={me}
      ministryId={ministryId}
      author={(id) => people.get(id)}
      showLeaderBadge
      reactions={{ table: "ministry_message_reactions", column: "ministry_id", value: ministryId }}
      reportType="ministry_message"
      photoFolder={photoFolder(ministryId, "ministry", ministryId, me)}
      emptyText="No messages yet. Say hello to the brothers."
      placeholder="Message the ministry. Type @ to tag."
      draft={draft}
      onDraftChange={setDraft}
      onSend={onSend}
      onDelete={(id) => void remove(id)}
      onBlocked={() => void reload()}
      highlight={(m) => m.mentions.includes(me)}
      renderText={(m) => <MessageBody message={m} people={people} />}
      aboveComposer={
        showEveryone || suggestions.length ? (
          <View style={[styles.suggestions, { borderTopColor: c.border, backgroundColor: c.field }]}>
            {showEveryone ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Tag everyone in the ministry"
                onPress={() => setDraft((d) => d.replace(/@([^@\n]{0,30})$/, "@everyone "))} style={styles.suggestion}>
                <Text style={{ color: c.accent, fontSize: 16, fontWeight: "700" }}>@everyone</Text>
                <Text style={{ color: c.muted, fontSize: 13 }}>Whole ministry</Text>
              </Pressable>
            ) : null}
            {suggestions.map(([id, p]) => (
              <Pressable key={id} accessibilityRole="button" accessibilityLabel={`Tag ${p.name}`} onPress={() => pick(id, p.name)} style={styles.suggestion}>
                <Text style={{ color: c.text, fontSize: 16 }}>@{p.name}</Text>
                {p.isLeader ? <Text style={{ color: c.muted, fontSize: 13 }}>Leader</Text> : null}
              </Pressable>
            ))}
          </View>
        ) : null
      }
    />
  );
}

// The text with each real tag (@name of a man in m.mentions) in gold.
function MessageBody({ message, people }: { message: MinistryMessage; people: Map<string, Person> }) {
  const c = useColors();
  const names = message.mentions
    .map((id) => people.get(id)?.name)
    .filter((n): n is string => !!n)
    .sort((a, b) => b.length - a.length)
    .map((n) => `@${n}`);
  // Keep the reserved broadcast tag separate from individual member IDs.
  if (people.get(message.profile_id)?.isLeader) {
    for (const match of message.body.matchAll(/(?:^|[^\p{L}\p{N}_@])(@everyone)(?=[^\p{L}\p{N}_]|$)/giu)) {
      if (match[1] && !names.includes(match[1])) names.push(match[1]);
    }
  }
  const parts = names.length
    ? message.body.split(new RegExp(`(${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`))
    : [message.body];
  return (
    <Text style={{ color: c.text, fontSize: 16, lineHeight: 21 }}>
      {parts.map((part, i) =>
        names.includes(part) ? (
          <Text key={i} style={{ color: c.accent, fontWeight: "700" }}>{part}</Text>
        ) : (
          <Linkify key={i} text={part} />
        ),
      )}
    </Text>
  );
}

const styles = StyleSheet.create({
  suggestions: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 4 },
  suggestion: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, minHeight: 44 },
});
