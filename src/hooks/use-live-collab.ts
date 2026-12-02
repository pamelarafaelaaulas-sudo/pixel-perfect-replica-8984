import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type LivePeer = { userId: string; name: string; field: string | null };

/** Live co-editing for one group: presence (who is online / in which field) + broadcast of typed values. */
export function useLiveCollab(
  groupId: string,
  me: { id: string; name: string } | null,
  onRemote: (field: string, value: unknown) => void,
  onSaved?: () => void,
  onCheckin?: () => void,
  onAssistant?: () => void,
) {
  const [peers, setPeers] = useState<LivePeer[]>([]);
  // Field -> teammate whose unsaved typing it shows; cleared when that teammate saves.
  const [owners, setOwners] = useState<Record<string, string>>({});
  const meId = useRef(me?.id);
  meId.current = me?.id;
  const chan = useRef<RealtimeChannel | null>(null);
  const field = useRef<string | null>(null);
  const remote = useRef(onRemote);
  remote.current = onRemote;
  const saved = useRef(onSaved);
  saved.current = onSaved;
  const checkin = useRef(onCheckin);
  checkin.current = onCheckin;
  const assistant = useRef(onAssistant);
  assistant.current = onAssistant;
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    if (!me) return;
    const channel = supabase.channel(`group-live:${groupId}`, {
      config: { private: true, presence: { key: me.id }, broadcast: { self: false } },
    });
    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<LivePeer>();
        setPeers(
          Object.values(state)
            .map((list) => list[list.length - 1])
            .filter((p): p is LivePeer & { presence_ref: string } => !!p && p.userId !== me.id),
        );
      })
      .on("broadcast", { event: "edit" }, ({ payload }) => {
        const p = payload as { field?: string; value?: unknown; from?: string };
        if (!p.field) return;
        const f = p.field;
        const from = p.from ?? "";
        // "column/item/cell" messages hold the whole column: its unsaved text lives in that draft key.
        const held = f.split("/")[0] ?? f;
        setOwners((o) => (o[held] === from ? o : { ...o, [held]: from }));
        remote.current(f, p.value);
      })
      .on("broadcast", { event: "saved" }, ({ payload }) => {
        const from = (payload as { from?: string }).from;
        setOwners((o) => Object.fromEntries(Object.entries(o).filter(([, owner]) => !!from && owner !== from)));
        saved.current?.();
      })
      .on("broadcast", { event: "checkin" }, () => checkin.current?.())
      .on("broadcast", { event: "assistant" }, () => assistant.current?.())
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") await channel.track({ userId: me.id, name: me.name, field: field.current });
      });
    chan.current = channel;
    const t = timers.current;
    return () => {
      Object.values(t).forEach(clearTimeout);
      chan.current = null;
      supabase.removeChannel(channel);
    };
  }, [groupId, me?.id, me?.name]);

  const focus = useCallback(
    (f: string | null) => {
      field.current = f;
      if (me) void chan.current?.track({ userId: me.id, name: me.name, field: f });
    },
    [me],
  );

  /** Send a field value to the other members (throttled ~150ms per field). */
  const send = useCallback((f: string, value: unknown) => {
    clearTimeout(timers.current[f]);
    timers.current[f] = setTimeout(() => {
      void chan.current?.send({ type: "broadcast", event: "edit", payload: { field: f, value, from: meId.current } });
    }, 150);
  }, []);

  const editingBy = useCallback((f: string) => peers.find((p) => p.field === f) ?? null, [peers]);
  const notifySaved = useCallback(() => {
    void chan.current?.send({ type: "broadcast", event: "saved", payload: { from: meId.current } });
  }, []);

  /** Tell teammates the weekly check-in was registered, so their reminder goes away at once. */
  const notifyCheckin = useCallback(() => {
    void chan.current?.send({ type: "broadcast", event: "checkin", payload: { from: meId.current } });
  }, []);

  /** Tell teammates the shared Dra. Flow conversation has a new answer. */
  const notifyAssistant = useCallback(() => {
    void chan.current?.send({ type: "broadcast", event: "assistant", payload: { from: meId.current } });
  }, []);

  /** Fields showing unsaved text of a teammate who is still online. */
  const held = useMemo(
    () => Object.keys(owners).filter((f) => peers.some((p) => p.userId === owners[f])),
    [owners, peers],
  );

  return { peers, focus, send, editingBy, notifySaved, notifyCheckin, notifyAssistant, held };
}
