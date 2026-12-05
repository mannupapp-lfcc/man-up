import Ionicons from "@expo/vector-icons/Ionicons";
import type { DbEnum } from "@manup/shared";
import { Image } from "expo-image";
import { useState, type ReactNode } from "react";
import { ActivityIndicator, Alert, FlatList, Keyboard, Linking, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { KeyboardView } from "@/components/KeyboardView";
import { Linkify } from "@/components/Linkify";
import { MessageMenu, REACTION_ROOM, ReactionRow } from "@/components/Reactions";
import { openOwnMessageMenu, openSafetyMenu } from "@/components/safety";
import { ChoiceSheet, useColors } from "@/components/ui";
import { photoSize, pickPhoto, preparePhoto, uploadPhoto, useSignedPhotos, type PreparedPhoto, type SentPhoto } from "@/lib/chatImages";
import type { ChatMessage } from "@/lib/chatMessages";
import { timeAgo } from "@/lib/pray";
import { useReactions, type ReactionKind, type ReactionScope } from "@/lib/reactions";

export type Author = { name: string; isLeader?: boolean };

// One chat room: the message list, long-press menu (react, delete his own, report
// or block), reactions, and the composer (text and one photo). Each screen supplies
// where the messages live and how a message is sent; who can read or post, and who
// can see a photo, is decided by RLS.
export function ChatRoom<M extends ChatMessage>(props: {
  messages: M[];
  me: string;
  ministryId: string;
  author: (profileId: string) => Author | undefined;
  showLeaderBadge?: boolean;
  reactions: ReactionScope;
  reportType: DbEnum<"report_target">;
  // Where his photos for this room are uploaded (photoFolder in lib/chatImages).
  photoFolder: string;
  emptyText: string;
  placeholder: string;
  draft: string;
  onDraftChange: (text: string) => void;
  // Returns an error message, or null once sent (the draft is then cleared).
  onSend: (body: string, photo: SentPhoto | null) => Promise<string | null>;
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
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const { byMessage, toggle, reload: reloadReactions } = useReactions(props.reactions, messages.map((m) => m.id), me);
  const photoUrl = useSignedPhotos(messages.map((m) => m.image_path).filter((p): p is string => !!p));
  const canSend = !sending && !preparing && (!!draft.trim() || !!photo);

  async function choose(source: "camera" | "library") {
    const picked = await pickPhoto(source);
    if (!picked) return;
    if (typeof picked === "object") {
      return Alert.alert("Camera is off", "Allow Man Up to use the camera in your phone's settings.", [
        { text: "Not now", style: "cancel" },
        { text: "Open settings", onPress: () => void Linking.openSettings() },
      ]);
    }
    setPreparing(true);
    try {
      setPhoto(await preparePhoto(picked));
    } catch (e) {
      Alert.alert("Could not use that photo", e instanceof Error ? e.message : "Try another one.");
    } finally {
      setPreparing(false);
    }
  }

  async function send() {
    if (!canSend) return;
    setSending(true);
    let sent: SentPhoto | null = null;
    if (photo) {
      try {
        sent = { path: await uploadPhoto(props.photoFolder, photo), width: photo.width, height: photo.height };
      } catch (e) {
        setSending(false);
        return Alert.alert("Photo not sent", e instanceof Error ? e.message : "Check your connection and try again.");
      }
    }
    const err = await props.onSend(draft.trim(), sent);
    setSending(false);
    if (err) return Alert.alert("Not sent", err);
    props.onDraftChange("");
    setPhoto(null);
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

  // The picker cannot open while the sheet is still closing on iOS.
  const afterSheet = (fn: () => void) => setTimeout(fn, Platform.OS === "ios" ? 400 : 0);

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
            const url = m.image_path ? photoUrl(m.image_path) : null;
            const reacted = !!byMessage.get(m.id)?.length;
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
                    reacted && { paddingBottom: 10 + REACTION_ROOM },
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
                  {m.image_path ? (
                    <ChatPhoto
                      path={m.image_path}
                      url={url}
                      size={photoSize(m.image_width, m.image_height)}
                      onOpen={setViewing}
                      onLongPress={() => setMenuFor(m)}
                    />
                  ) : null}
                  {m.body.trim() ? (
                    props.renderText ? (
                      props.renderText(m)
                    ) : (
                      <Text style={{ color: c.text, fontSize: 16, lineHeight: 21 }}><Linkify text={m.body} /></Text>
                    )
                  ) : null}
                  <Text style={{ color: c.muted, fontSize: 11, alignSelf: "flex-end" }}>{timeAgo(new Date(m.created_at))}</Text>
                </Pressable>
                <ReactionRow
                  reactions={byMessage.get(m.id)}
                  me={me}
                  names={(id) => author(id)?.name}
                  onToggle={(kind) => void react(m, kind)}
                  alignEnd={mine}
                  overlap
                />
              </View>
            );
          }}
        />
        <MessageMenu
          visible={!!menuFor}
          mine={menuFor?.profile_id === me}
          author={menuFor ? author(menuFor.profile_id)?.name : undefined}
          preview={menuFor ? menuFor.body.trim() || "Photo" : undefined}
          myKinds={new Set((menuFor ? byMessage.get(menuFor.id) ?? [] : []).filter((r) => r.profile_id === me).map((r) => r.reaction))}
          onReact={(kind) => menuFor && void react(menuFor, kind)}
          onDelete={() => menuFor && openOwnMessageMenu(() => props.onDelete(menuFor.id))}
          onReport={() => menuFor && reportOrBlock(menuFor)}
          onClose={() => setMenuFor(null)}
        />
        <ChoiceSheet
          visible={choosing}
          title="Add a photo"
          choices={[
            { label: "Take a photo", onPress: () => afterSheet(() => void choose("camera")) },
            { label: "Choose from library", onPress: () => afterSheet(() => void choose("library")) },
          ]}
          onClose={() => setChoosing(false)}
        />
        <PhotoViewer url={viewing} onClose={() => setViewing(null)} />
        {props.aboveComposer}
        {photo || preparing ? (
          <View style={[styles.attachment, { borderTopColor: c.border, backgroundColor: c.bg }]}>
            <View style={[styles.thumb, { backgroundColor: c.field, borderColor: c.border }]}>
              {photo ? <Image source={{ uri: photo.uri }} style={styles.fill} contentFit="cover" /> : <ActivityIndicator color={c.muted} />}
            </View>
            <Text style={{ color: c.muted, flex: 1 }}>{preparing ? "Getting the photo ready..." : "Photo ready to send"}</Text>
            {photo && !sending ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Remove photo" onPress={() => setPhoto(null)} hitSlop={10}>
                <Ionicons name="close-circle" size={26} color={c.muted} />
              </Pressable>
            ) : null}
          </View>
        ) : null}
        <View style={[styles.composer, { borderTopColor: c.border, backgroundColor: c.bg }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add a photo"
            disabled={sending || preparing}
            onPress={() => {
              Keyboard.dismiss();
              setChoosing(true);
            }}
            style={[styles.attach, { opacity: sending || preparing ? 0.5 : 1 }]}
          >
            <Ionicons name="camera-outline" size={26} color={c.accent} />
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={props.onDraftChange}
            placeholder={props.placeholder}
            placeholderTextColor={c.muted}
            multiline
            maxLength={2000}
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
            {sending ? <ActivityIndicator color={c.onAccent} /> : <Text style={{ color: c.onAccent, fontWeight: "700" }}>Send</Text>}
          </Pressable>
        </View>
      </KeyboardView>
    </SafeAreaView>
  );
}

// A photo inside a message bubble. Tap to open it full screen.
export function ChatPhoto({ path, url, size, onOpen, onLongPress }: {
  path: string;
  url: string | null;
  size: { width: number; height: number };
  onOpen: (url: string) => void;
  onLongPress?: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel="Photo. Tap to open."
      onPress={() => url && onOpen(url)}
      onLongPress={onLongPress}
      style={[styles.photo, size, { backgroundColor: c.bg }]}
    >
      {url ? (
        <Image source={{ uri: url, cacheKey: path }} style={styles.fill} contentFit="cover" cachePolicy="memory-disk" transition={150} />
      ) : (
        <ActivityIndicator color={c.muted} />
      )}
    </Pressable>
  );
}

// Full-screen photo. Tap anywhere (or back) to close.
export function PhotoViewer({ url, onClose }: { url: string | null; onClose: () => void }) {
  const c = useColors();
  return (
    <Modal visible={!!url} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={[styles.flex, { backgroundColor: c.bg }]} onPress={onClose} accessibilityLabel="Close photo">
        {url ? <Image source={{ uri: url }} style={styles.fill} contentFit="contain" /> : null}
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  fill: { width: "100%", height: "100%" },
  list: { padding: 12, gap: 8 },
  item: { maxWidth: "85%", gap: 4, alignSelf: "flex-start" },
  bubble: { borderRadius: 14, padding: 10, gap: 4, alignSelf: "flex-start" },
  mine: { alignSelf: "flex-end" },
  author: { flexDirection: "row", alignItems: "center", gap: 6 },
  badge: { fontSize: 10, fontWeight: "800", paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, overflow: "hidden" },
  photo: { borderRadius: 10, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  attachment: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  thumb: { width: 56, height: 56, borderRadius: 8, borderWidth: 1, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 8, padding: 10, borderTopWidth: StyleSheet.hairlineWidth },
  attach: { height: 44, width: 36, alignItems: "center", justifyContent: "center" },
  input: { flex: 1, borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, maxHeight: 120 },
  send: { borderRadius: 20, paddingHorizontal: 18, height: 44, minWidth: 72, alignItems: "center", justifyContent: "center" },
});
