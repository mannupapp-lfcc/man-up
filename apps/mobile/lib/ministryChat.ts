import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./auth";
import type { SentPhoto } from "./chatImages";
import { useChatMessages, type ChatMessage } from "./chatMessages";
import { supabase } from "./supabase";

export type MinistryMessage = ChatMessage & { mentions: string[] };
export type Person = { name: string; isLeader: boolean };

const COLUMNS = "id, profile_id, body, image_path, image_width, image_height, mentions, created_at";

// Names for the ministry-wide rooms. profiles outside his group are not readable
// directly, so they come from ministry_people(): current members only, name and
// whether he leads.
export function useMinistryPeople(ministryId: string | null, messages: ChatMessage[] | null) {
  const [people, setPeople] = useState<Map<string, Person>>(new Map());

  const load = useCallback(async () => {
    if (!ministryId) return;
    const { data } = await supabase.rpc("ministry_people", { p_ministry: ministryId });
    setPeople(new Map((data ?? []).map((p) => [p.profile_id, { name: p.full_name, isLeader: p.is_leader }])));
  }, [ministryId]);

  useEffect(() => {
    void load();
  }, [load]);

  // A man who joined after the names loaded: fetch them again, once per unknown man
  // (a man who has left the ministry stays unnamed and must not loop).
  const asked = useRef(new Set<string>());
  useEffect(() => {
    const unknown = (messages ?? []).map((m) => m.profile_id).filter((id) => !people.has(id) && !asked.current.has(id));
    if (!unknown.length) return;
    unknown.forEach((id) => asked.current.add(id));
    void load();
  }, [messages, people, load]);

  return { people, reload: load };
}

// Ministry chat: every current member of the ministry reads it (RLS), minus men he
// has blocked.
export function useMinistryChat() {
  const { state: auth } = useAuth();
  const ministryId = auth.status === "ready" ? auth.membership.ministryId : null;
  const chat = useChatMessages<MinistryMessage>("ministry_messages", "ministry_id", ministryId, COLUMNS);
  const { people, reload: reloadPeople } = useMinistryPeople(ministryId, chat.messages);

  // Posting goes through post_ministry_message: it keeps only valid tags and queues
  // the alerts (tagged men, or everyone when a leader explicitly uses @everyone).
  async function send(body: string, mentions: string[], photo: SentPhoto | null) {
    if (!ministryId) return "Not signed in.";
    const { data, error } = await supabase.rpc("post_ministry_message", {
      p_ministry: ministryId, p_body: body, p_mentions: mentions, ...(photo ? { p_image_path: photo.path, p_image_width: photo.width, p_image_height: photo.height } : {}),
    });
    if (error) return error.message;
    chat.add(data);
    return null;
  }

  const reload = async () => {
    await Promise.all([chat.reload(), reloadPeople()]);
  };

  return { messages: chat.messages, people, error: chat.error, reload, send, remove: chat.remove };
}
