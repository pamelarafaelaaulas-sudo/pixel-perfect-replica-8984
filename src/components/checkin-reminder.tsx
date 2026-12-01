import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList } from "lucide-react";
import { checkinsQuery } from "@/lib/monitor-queries";
import { checkinPending } from "@/lib/checkin";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CheckinForm } from "./group-checkin";

/** Floating reminder shown only while the team has no check-in for the current week; sits above the Dra. Flow button. */
export function CheckinReminder({ groupId, onDone }: { groupId: string; onDone?: () => void }) {
  const [open, setOpen] = useState(false);
  // Teammates are told live through `onDone`; polling is only the fallback for a missed message.
  const { data } = useQuery({ ...checkinsQuery(groupId), refetchInterval: 30000 });
  if (!data || (!open && !checkinPending(data))) return null;
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Check-in da semana pendente"
          className="fixed bottom-22 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-border bg-card p-3 text-sm font-medium text-foreground shadow-lg transition-transform hover:scale-105 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:bottom-24 sm:right-6 sm:px-4 sm:py-2.5 print:hidden"
        >
          <span className="relative">
            <ClipboardList className="size-5 text-primary" />
            <span className="absolute -right-1 -top-1 size-2.5 rounded-full bg-warning ring-2 ring-card" />
          </span>
          <span className="hidden sm:inline">Check-in da semana pendente</span>
        </button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Check-in da semana</SheetTitle>
          <SheetDescription>Leva 1 minuto. Um registro por equipe a cada semana.</SheetDescription>
        </SheetHeader>
        <div className="mt-4">
          <CheckinForm groupId={groupId} idPrefix="reminder-checkin" onDone={() => { setOpen(false); onDone?.(); }} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
