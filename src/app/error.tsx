"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Erro de rota capturado:", error);
  }, [error]);

  return (
    <div className="card mx-auto flex max-w-lg flex-col items-center justify-center gap-4 px-6 py-14 text-center sm:px-12 sm:py-20">
      <span
        aria-hidden="true"
        className="grid h-14 w-14 place-items-center rounded-2xl bg-danger-100 text-danger-600"
      >
        <AlertTriangle className="h-7 w-7" />
      </span>
      <h2 className="font-display text-[18px] font-bold text-navy-950">
        Algo deu errado nesta página
      </h2>
      <p className="max-w-md text-[14px] leading-relaxed text-ink-soft">
        Ocorreu um erro inesperado ao renderizar esta página. Tente novamente —
        se o problema persistir, verifique os dados importados ou recarregue a
        aplicação.
      </p>
      {error.digest && (
        <p className="text-[12px] text-ink-faint">
          Código do erro: <code className="font-mono">{error.digest}</code>
        </p>
      )}
      <button
        type="button"
        onClick={reset}
        className="btn-primary mt-2 inline-flex items-center gap-2"
      >
        <RefreshCw className="h-4 w-4" />
        Tentar novamente
      </button>
    </div>
  );
}
