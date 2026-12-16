import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Pencil, Shuffle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { AVATAR_PARTS, AVATAR_PART_ORDER, DEFAULT_AVATAR, parseAvatar, randomAvatar, type AvatarConfig, type AvatarPart } from "@/lib/avatar";
import { cn } from "@/lib/utils";
import { AvatarArt, StudentAvatar } from "@/components/student-avatar";

type Option = { key: string; label: string; color?: string };

/** The signed-in student's avatar; clicking it opens the avatar maker. */
export function AvatarEditorButton({ userId, name, avatar }: { userId: string; name: string; avatar: unknown }) {
  const [open, setOpen] = useState(false);
  const has = parseAvatar(avatar) !== null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={has ? "Editar meu avatar" : "Criar meu avatar"}
        className="group relative shrink-0 rounded-full outline-hidden ring-4 ring-highlight transition focus-visible:ring-primary"
      >
        <StudentAvatar avatar={avatar} name={name} className="size-20 text-2xl shadow-paper md:size-24" />
        <span className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full bg-primary text-primary-foreground shadow-paper">
          <Pencil className="size-4" />
        </span>
      </button>
      {open && <AvatarEditor userId={userId} initial={parseAvatar(avatar) ?? DEFAULT_AVATAR} onClose={() => setOpen(false)} />}
    </>
  );
}

function AvatarEditor({ userId, initial, onClose }: { userId: string; initial: AvatarConfig; onClose: () => void }) {
  const qc = useQueryClient();
  const [config, setConfig] = useState<AvatarConfig>(initial);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("profiles").update({ avatar: config }).eq("id", userId);
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["me"] }),
        qc.invalidateQueries({ queryKey: ["group"] }),
      ]);
      toast.success("Avatar salvo!");
      onClose();
    },
    onError: () => toast.error("Não foi possível salvar o avatar. Tente de novo."),
  });

  const pick = (part: AvatarPart, key: string) => setConfig((c) => ({ ...c, [part]: key }) as AvatarConfig);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[92dvh] max-w-lg flex-col gap-4 overflow-hidden">
        <DialogHeader>
          <DialogTitle>Meu avatar</DialogTitle>
          <DialogDescription>Monte o seu personagem. Ele aparece para o seu grupo e para a professora.</DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-center gap-4">
          <AvatarArt config={config} label="Prévia do avatar" className="size-32 shadow-paper sm:size-36" />
          <Button type="button" variant="outline" size="sm" onClick={() => setConfig(randomAvatar(Math.random))}>
            <Shuffle /> Sortear
          </Button>
        </div>

        <div className="-mx-2 min-h-0 flex-1 space-y-4 overflow-y-auto px-2 pb-1">
          {AVATAR_PART_ORDER.map((part) => {
            const options: readonly Option[] = AVATAR_PARTS[part].options;
            return (
              <fieldset key={part}>
                <legend className="mb-1.5 text-sm font-medium">{AVATAR_PARTS[part].label}</legend>
                <div className="flex flex-wrap gap-2">
                  {options.map((o) => {
                    const on = config[part] === o.key;
                    return o.color ? (
                      <button
                        key={o.key}
                        type="button"
                        aria-label={o.label}
                        title={o.label}
                        aria-pressed={on}
                        onClick={() => pick(part, o.key)}
                        style={{ backgroundColor: o.color }}
                        className={cn(
                          "grid size-9 place-items-center rounded-full border border-border outline-hidden transition focus-visible:ring-3 focus-visible:ring-ring",
                          on && "ring-3 ring-primary ring-offset-2 ring-offset-background",
                        )}
                      >
                        {on && <Check className="size-4 rounded-full bg-background/80 p-0.5 text-foreground" />}
                      </button>
                    ) : (
                      <button
                        key={o.key}
                        type="button"
                        aria-pressed={on}
                        onClick={() => pick(part, o.key)}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-sm outline-hidden transition focus-visible:ring-3 focus-visible:ring-ring",
                          on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-accent",
                        )}
                      >
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="button" onClick={() => save.mutate()} disabled={save.isPending}>
            {save.isPending ? "Salvando…" : "Salvar avatar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
