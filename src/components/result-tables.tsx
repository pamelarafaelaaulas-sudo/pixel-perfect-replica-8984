import { Plus, Table2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  addCol, addRow, emptyTable, MAX_TABLE_COLS, MAX_TABLE_ROWS, parsePastedTable, removeCol, removeRow,
  tableCaption, tableSource, type ResultTable,
} from "@/lib/result-tables";
import { itemsInUse, newItemId, type ItemOp } from "@/lib/item-collab";
import { LIVE_RING, LiveItemNotice, liveCell, type LiveItems } from "@/components/live-item";
import { cn } from "@/lib/utils";

/** Read-only ABNT table (caption above, source below). */
export function ResultTableView({ table, index }: { table: ResultTable; index: number }) {
  const [head, ...body] = table.rows;
  return (
    <figure className="my-4 overflow-x-auto">
      <figcaption className="mb-1 text-sm font-medium">{tableCaption(index, table.title)}</figcaption>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-y-2 border-foreground">
            {(head ?? []).map((c, j) => <th key={j} className="px-2 py-1 text-left font-semibold">{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {body.map((r, i) => (
            <tr key={i} className={i === body.length - 1 ? "border-b-2 border-foreground" : ""}>
              {r.map((c, j) => <td key={j} className="px-2 py-1">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-xs text-muted-foreground">{tableSource(table.source)}</p>
    </figure>
  );
}

/** Every change is one operation on one table (a cell, the title, the grid), so teammates can type in other cells at the same time. */
export function ResultTablesEditor({ value, onOp, live, editable, label = "Tabelas" }: { value: ResultTable[]; onOp: (op: ItemOp) => void; live: LiveItems; editable: boolean; label?: string }) {
  const inUse = itemsInUse(live.peers, live.column);
  return (
    <div className="space-y-4 rounded-lg border border-dashed p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-2 font-medium"><Table2 className="h-4 w-4 text-primary" /> {label}</p>
          <p className="text-xs text-muted-foreground">
            Opcional, para organizar dados. A 1ª linha é o cabeçalho. Você pode colar uma tabela do Excel ou Google Planilhas na primeira célula.
            O texto das tabelas não conta nas palavras.
          </p>
        </div>
        {editable && (
          <Button type="button" size="sm" variant="outline" onClick={() => onOp({ t: "add", item: emptyTable(3, 3, newItemId()) })}>
            <Plus className="mr-1 h-4 w-4" /> Adicionar tabela
          </Button>
        )}
      </div>
      {value.map((t, i) => {
        const cols = t.rows[0]?.length ?? 1;
        const busy = inUse.get(t.id);
        const set = (path: string, v: unknown) => onOp({ t: "set", id: t.id, path, value: v });
        const title = liveCell(live, t.id, "title");
        const source = liveCell(live, t.id, "source");
        return (
          <div key={t.id} className={cn("space-y-2 rounded-md border bg-muted/50 p-3", busy ? "border-info" : "border-transparent")}>
            <LiveItemNotice who={busy} what="esta tabela" />
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-sm font-medium">Tabela {i + 1} –</span>
              <Input value={t.title} placeholder="Título (ex.: Variação do pH da água por semana)" className={cn(title.who && LIVE_RING)} {...title.props} onChange={(e) => set("title", e.target.value)} />
              {editable && (
                <Button type="button" size="icon" variant="ghost" disabled={!!busy} aria-label={`Remover tabela ${i + 1}`} onClick={() => onOp({ t: "remove", id: t.id })}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="border-collapse">
                <tbody>
                  {t.rows.map((r, ri) => (
                    <tr key={ri}>
                      {r.map((c, ci) => {
                        const cell = liveCell(live, t.id, `rows.${ri}.${ci}`);
                        return (
                          <td key={ci} className="p-0.5">
                            <Input
                              className={cn("h-8 min-w-24", ri === 0 && "font-semibold", cell.who && LIVE_RING)}
                              value={c}
                              aria-label={`Tabela ${i + 1}, linha ${ri + 1}, coluna ${ci + 1}`}
                              placeholder={ri === 0 ? `Coluna ${ci + 1}` : ""}
                              {...cell.props}
                              onChange={(e) => set(`rows.${ri}.${ci}`, e.target.value)}
                              onPaste={(e) => {
                                const grid = parsePastedTable(e.clipboardData.getData("text"));
                                if (grid && grid.length > 1 && !busy) {
                                  e.preventDefault();
                                  set("rows", grid);
                                }
                              }}
                            />
                          </td>
                        );
                      })}
                      {editable && ri > 0 && t.rows.length > 2 && (
                        <td><Button type="button" size="icon" variant="ghost" className="h-7 w-7" disabled={!!busy} aria-label="Remover linha" onClick={() => set("rows", removeRow(t, ri).rows)}><X className="h-3 w-3" /></Button></td>
                      )}
                    </tr>
                  ))}
                  {editable && cols > 1 && (
                    <tr>
                      {Array.from({ length: cols }, (_, ci) => (
                        <td key={ci} className="text-center">
                          <Button type="button" size="sm" variant="ghost" className="h-6 text-xs text-muted-foreground" disabled={!!busy} onClick={() => set("rows", removeCol(t, ci).rows)}>remover coluna</Button>
                        </td>
                      ))}
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {editable && (
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="secondary" disabled={t.rows.length >= MAX_TABLE_ROWS} onClick={() => set("rows", addRow(t).rows)}><Plus className="mr-1 h-3 w-3" /> Linha</Button>
                <Button type="button" size="sm" variant="secondary" disabled={cols >= MAX_TABLE_COLS} onClick={() => set("rows", addCol(t).rows)}><Plus className="mr-1 h-3 w-3" /> Coluna</Button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-sm">Fonte:</span>
              <Input value={t.source} placeholder="Elaborado pelos autores (deixe vazio) ou cite a fonte" className={cn(source.who && LIVE_RING)} {...source.props} onChange={(e) => set("source", e.target.value)} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
