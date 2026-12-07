import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, Download, Loader2, Lock, Unlock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FairAttendees } from "@/components/fair-attendees";
import { StudentFairCard, downloadBannerModel, useFairData } from "@/components/fair-accreditation";
import { fairAccess, registrationProgress, type FairAccess } from "@/lib/fair-attendees";
import { FAIR_STATUS_LABEL } from "@/lib/fair-docs";
import { fmtDateTime } from "@/lib/format";

const LOCKED_TEXT: Record<Exclude<FairAccess, "liberado">, { title: string; text: string }> = {
  aguardando: {
    title: "Aguardando a aprovação da professora",
    text: "A inscrição e os documentos abrem aqui assim que a professora aprovar o grupo para a feira externa. Vocês não precisam fazer nada agora.",
  },
  ajustes: {
    title: FAIR_STATUS_LABEL["ajustes"]!,
    text: "A professora pediu ajustes no projeto antes de aprovar o grupo para a feira. A inscrição abre depois da aprovação.",
  },
  recusado: {
    title: FAIR_STATUS_LABEL["recusado"]!,
    text: "O grupo não foi selecionado para a feira externa desta vez; por isso a inscrição continua fechada.",
  },
};

/** Student: "Inscrição em Feira Externa & Documentação" — locked until the teacher approves the group. */
export function FairRegistration({ groupId, interest, fairs }: { groupId: string; interest: boolean; fairs: string[] }) {
  const { data, isLoading } = useFairData(groupId);
  const attendees = useQuery({
    queryKey: ["fair-attendees", groupId, "progress"],
    queryFn: async () => {
      const { data, error } = await supabase.from("fair_attendees").select("student_id, image_term_path").eq("group_id", groupId);
      if (error) throw error;
      return data ?? [];
    },
    refetchInterval: 15_000,
  });
  if (isLoading || !data) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Carregando…
      </p>
    );
  }
  const access = fairAccess(data.approval?.status);

  if (access !== "liberado") {
    const t = LOCKED_TEXT[access];
    return (
      <div className="card-paper space-y-3 p-6 text-center" data-testid="fair-locked">
        <Lock className="mx-auto size-8 text-muted-foreground" />
        <h2 className="text-xl font-semibold">{t.title}</h2>
        <p className="mx-auto max-w-xl text-sm text-muted-foreground">{t.text}</p>
        {data.approval?.note && (
          <p className="mx-auto max-w-xl rounded-lg bg-muted p-3 text-left text-sm text-foreground">
            <span className="font-medium">Recado da professora:</span> {data.approval.note}
          </p>
        )}
        {!interest && (
          <p className="text-sm text-muted-foreground">
            Para a professora saber que o grupo quer participar, marquem o interesse em{" "}
            <Link to="/aluno/projeto/$groupId" params={{ groupId }} className="font-medium text-primary underline">
              Participação em feiras externas
            </Link>{" "}
            na página do projeto.
          </p>
        )}
      </div>
    );
  }

  const progress = registrationProgress(attendees.data ?? []);
  return (
    <div className="space-y-6" data-testid="fair-open">
      <div className="card-paper space-y-2 p-5">
        <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
          <Unlock className="size-5 text-success" /> Inscrição liberada
          {progress.registered > 0 && progress.pending === 0 && (
            <Badge>
              <CheckCircle2 className="size-3" /> Todos com termo enviado
            </Badge>
          )}
        </h2>
        <p className="text-sm text-muted-foreground">
          {fairs.length > 0 ? `Feira(s): ${fairs.join(" + ")}. ` : ""}
          {progress.registered === 0
            ? "Nenhum integrante inscrito ainda."
            : `${progress.registered} integrante(s) inscrito(s), ${progress.complete} com o termo de imagem enviado.`}
          {data.approval?.docs_due_at ? ` Prazo: ${fmtDateTime(data.approval.docs_due_at)}.` : ""}
        </p>
        {fairs.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {fairs.map((f) => (
              <Button key={f} size="sm" variant="outline" onClick={() => downloadBannerModel(f)}>
                <Download /> Modelo de banner {f}
              </Button>
            ))}
          </div>
        )}
      </div>

      <section className="card-paper space-y-3 p-5">
        <div>
          <h2 className="text-lg font-semibold">1. Dados de cada integrante</h2>
          <p className="text-sm text-muted-foreground">
            Marque quem vai à feira presencialmente e preencha CPF, WhatsApp e tamanho da camiseta. Depois de salvar, envie o Termo de
            Imagem assinado daquele integrante.
          </p>
        </div>
        <FairAttendees groupId={groupId} />
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold">2. Documentos do grupo</h2>
          <p className="text-sm text-muted-foreground">Baixe cada modelo, colha as assinaturas e envie. A professora confere um por um.</p>
        </div>
        <StudentFairCard groupId={groupId} />
      </section>
    </div>
  );
}
