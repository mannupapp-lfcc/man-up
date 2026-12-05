import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";

// The chat tables. Each one's read policy decides who sees what (current members of
// that room, minus men he has blocked); Realtime applies the same policy to live
// updates.
export type ChatTable = "group_messages" | "ministry_messages" | "leader_messages";

export type ChatMessage = {
  id: string;
  profile_id: string;
  body: string;
  image_path: string | null;
  // The photo's size in pixels (0024), so its bubble has the right shape before it
  // loads. Empty for photos sent before then.
  image_width: number | null;
  image_height: number | null;
  created_at: string;
};

// The latest 50 messages of one room, kept live. `column`/`value` pick the room
// (group_id for a group chat, ministry_id for the ministry-wide rooms). A DELETE
// event carries only the id, so rows are dropped by id.
export function useChatMessages<M extends ChatMessage>(table: ChatTable, column: string, value: string | null, columns: string) {
  const [messages, setMessages] = useState<M[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    if (!value) return;
    const { data, error: err } = await supabase
      .from(table)
      .select(columns)
      .filter(column, "eq", value)
      .order("created_at", { ascending: false })
      .limit(50);
    setError(!!err);
    if (!err) setMessages((data ?? []) as unknown as M[]);
  }, [table, column, value, columns]);

  useEffect(() => {
    if (!value) return;
    void load();
    const channel = supabase
      .channel(`${table}-${value}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table, filter: `${column}=eq.${value}` }, (payload) =>
        add(payload.new as M),
      )
      .on("postgres_changes", { event: "DELETE", schema: "public", table }, (payload) =>
        drop((payload.old as { id: string }).id),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [table, column, value, load]);

  function add(m: M) {
    setMessages((prev) => (prev?.some((x) => x.id === m.id) ? prev : [m, ...(prev ?? [])]));
  }

  function drop(id: string) {
    setMessages((prev) => prev?.filter((x) => x.id !== id) ?? null);
  }

  async function remove(id: string) {
    await supabase.from(table).delete().eq("id", id);
    drop(id);
  }

  return { messages, error, reload: load, add, remove };
}
