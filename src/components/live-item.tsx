import type { LivePeer } from "@/hooks/use-live-collab";
import { cellEditor, itemField } from "@/lib/item-collab";

/** What a table or chart editor needs to co-edit cell by cell. */
export type LiveItems = { column: string; peers: LivePeer[]; onFocus: (field: string | null) => void };

export const LIVE_RING = "border-info ring-2 ring-info/40";

/** Live props of one cell: tells teammates where this user is and holds the cell for whoever is in it. */
export function liveCell(live: LiveItems, id: string, path: string) {
  const field = itemField(live.column, id, path);
  const who = cellEditor(live.peers, field);
  return {
    who,
    props: {
      onFocus: () => live.onFocus(field),
      onBlur: () => live.onFocus(null),
      ...(who ? { readOnly: true, title: `${who.split(" ")[0]} está editando` } : {}),
    },
  };
}

/** "Fulana está editando esta tabela" notice shown on the item a teammate is in. */
export function LiveItemNotice({ who, what }: { who: string | undefined; what: string }) {
  if (!who) return null;
  return (
    <p className="flex min-w-0 items-center gap-1 text-xs font-medium text-info" role="status">
      <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-info" />
      <span className="truncate">{who.split(" ")[0]} está editando {what}</span>
    </p>
  );
}
