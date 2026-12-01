import { useEffect, useState } from "react";
import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { isRouteModuleError, retryRouteLoad } from "@/route-recovery";

export function RouteLoadError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const moduleError = isRouteModuleError(error);
  useEffect(() => {
    reportLovableError(error, { boundary: "route_load_error" });
  }, [error]);

  async function retry() {
    setBusy(true);
    try {
      await retryRouteLoad(error, {
        reload: () => window.location.reload(),
        invalidate: () => router.invalidate(),
        reset,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div role="alert" className="flex min-h-[50vh] items-center justify-center bg-background px-4 py-10">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold text-foreground">Esta página não carregou</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {moduleError ? "Não foi possível abrir a página. Recarregue para tentar novamente." : "Não foi possível carregar as informações. Tente novamente."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button onClick={() => void retry()} disabled={busy}><RefreshCw className="size-4" />{moduleError ? "Recarregar página" : "Tentar novamente"}</Button>
          <Button asChild variant="outline"><a href="/">Início</a></Button>
        </div>
      </div>
    </div>
  );
}

export function RouteLoadPending() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 10000);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div role="status" className="flex min-h-[50vh] flex-col items-center justify-center gap-4 bg-background px-4 py-10 text-muted-foreground">
      <LoaderCircle className="size-6 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      <p className="text-sm">{slow ? "O carregamento está demorando mais que o esperado." : "Carregando sua página…"}</p>
      {slow && <Button variant="outline" onClick={() => window.location.reload()}><RefreshCw className="size-4" />Recarregar página</Button>}
    </div>
  );
}