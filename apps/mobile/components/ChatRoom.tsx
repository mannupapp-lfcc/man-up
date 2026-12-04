import type { DbEnum } from "@manup/shared";
import { useState, type ReactNode } from "react";
import { Alert, FlatList, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { KeyboardView } from "@/components/KeyboardView";
import { Linkify } from "@/components/Linkify";
import { MessageMenu, ReactionRow } from "@/components/Reactions";
import { openOwnMessageMenu, openSafetyMenu } from "@/components/safety";
import { useColors } from "@/components/ui";
import type { ChatMessage } from "@/lib/chatMessages";
import { timeAgo } from "@/lib/pray";
import { useReactions, type ReactionKind, type ReactionScope } from "@/lib/reactions";

export type Author = { name: string; isLeader?: boolean };

// One chat room: the message list, long-press menu (react, delete his own, report
// or block), reactions, and the composer. Each screen supplies where the messages
// live and how a message is sent; who can read or post is decided by RLS.
export function ChatRoom<M extends ChatMessage>(props: {
  messages: M[];
  me: string;
  ministryId: string;
  author: (profileId: string) => Author | undefined;
  showLeaderBadge?: boolean;
  reactions: ReactionScope;
  reportType: DbEnum<"report_target">;
  emptyText: string;
  placeholder: string;
  draft: string;
  onDraftChange: (text: string) => void;
  // Returns an error message, or null once sent (the draft is then cleared).
  onSend: (body: string) => Promise<string | null>;
  onDelete: (id: string) => void;
  onBlocked: () => void;
  renderText?: (m: M) => ReactNode;
  highlight?: (m: M) => boolean;
  aboveComposer?: ReactNode;
}) {
  const { messages, me, ministryId, author, draft } = props;
  const c = useColors();
  const [sending, setSending] = useState(false);
  const [menuFor, setMenuFor] = useState<M | null>(null);
  const { byMessage, toggle, reload: reloadReactions } = useReactions(props.reactions, messages.map((m) => m.id), me);
  const canSend = !sending && !!draft.trim();

  async function send() {
    if (!canSend) return;
    setSending(true);
    const err = await props.onSend(draft.trim());
    setSending(false);
    if (err) return Alert.alert("Not sent", err);
    props.onDraftChange("");
  }

  async function react(m: M, kind: ReactionKind) {
    const err = await toggle(m.id, kind);
    if (err) Alert.alert("Could not react", err);
  }

  function reportOrBlock(m: M) {
    openSafetyMenu({
      ministryId,
      me,
      targetType: props.reportType,
      targetId: m.id,
      authorId: m.profile_id,
      authorName: author(m.profile_id)?.name,
      onBlocked: () => {
        props.onBlocked();
        void reloadReactions();
      },
    });
  }

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: c.bg }]} edges={["left", "right"]}>
      <KeyboardView>
        <FlatList
          style={styles.flex}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          inverted
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={{ color: c.muted, textAlign: "center" }}>{props.emptyText}</Text>}
          renderItem={({ item: m }) => {
            const mine = m.profile_id === me;
            const who = author(m.profile_id);
            return (
              <View style={[styles.item, mine && styles.mine]}>
                <Pressable
                  onPress={Keyboard.dismiss}
                  onLongPress={() => setMenuFor(m)}
                  accessibilityHint="Long press to react or for options"
                  style={[
                    styles.bubble,
                    mine ? [styles.mine, { backgroundColor: c.navy }] : { backgroundColor: c.field, borderColor: c.border, borderWidth: 1 },
                    props.highlight?.(m) && { borderColor: c.accent, borderWidth: 1, borderLeftWidth: 4 },
                  ]}
                >
                  {!mine ? (
                    <View style={styles.author}>
                      <Text style={{ color: c.accent, fontWeight: "700", fontSize: 13 }}>{who?.name ?? "Former member"}</Text>
                      {props.showLeaderBadge && who?.isLeader ? (
                        <Text style={[styles.badge, { color: c.onAccent, backgroundColor: c.accent }]}>Leader</Text>
                      ) : null}
                    </View>
                  ) : null}
                  {props.renderText ? (
                    props.renderText(m)
                  ) : (
                    <Text style={{ color: c.text, fontSize: 16, lineHeight: 21 }}><Linkify text={m.body} /></Text>
                  )}
                  <Text style={{ color: c.muted, fontSize: 11, alignSelf: "flex-end" }}>{timeAgo(new Date(m.created_at))}</Text>
                </Pressable>
                <ReactionRow
                  reactions={byMessage.get(m.id)}
                  me={me}
                  names={(id) => author(id)?.name}
                  onToggle={(kind) => void react(m, kind)}
                  alignEnd={mine}
                />
              </View>
            );
          }}
        />
        <MessageMenu
          visible={!!menuFor}
          mine={menuFor?.profile_id === me}
          author={menuFor ? author(menuFor.profile_id)?.name : undefined}
          preview={menuFor?.body}
          myKinds={new Set((menuFor ? byMessage.get(menuFor.id) ?? [] : []).filter((r) => r.profile_id === me).map((r) => r.reaction))}
          onReact={(kind) => menuFor && void react(menuFor, kind)}
          onDelete={() => menuFor && openOwnMessageMenu(() => props.onDelete(menuFor.id))}
          onReport={() => menuFor && reportOrBlock(menuFor)}
          onClose={() => setMenuFor(null)}
        />
        {props.aboveComposer}
        <View style={[styles.composer, { borderTopColor: c.border, backgroundColor: c.bg }]}>
          <TextInput
            value={draft}
            onChangeText={props.onDraftChange}
            placeholder={props.placeholder}
            placeholderTextColor={c.muted}
            multiline
            accessibilityLabel="Message"
            style={[styles.input, { color: c.text, backgroundColor: c.field, borderColor: c.border }]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send"
            disabled={!canSend}
            onPress={send}
            style={[styles.send, { backgroundColor: c.accent, opacity: canSend ? 1 : 0.5 }]}
          >
            <Text style={{ color: c.onAccent, fontWeight: "700" }}>Send</Text>
          </Pressable>
        </View>
      </KeyboardView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: 12, gap: 8 },
  item: { maxWidth: "85%", gap: 4, alignSelf: "flex-start" },
  bubble: { borderRadius: 14, padding: 10, gap: 2, alignSelf: "flex-start" },
  mine: { alignSelf: "flex-end" },
  author: { flexDirection: "row", alignItems: "center", gap: 6 },
  badge: { fontSize: 10, fontWeight: "800", paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, overflow: "hidden" },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 8, padding: 10, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, maxHeight: 120 },
  send: { borderRadius: 20, paddingHorizontal: 18, height: 44, justifyContent: "center" },
});
