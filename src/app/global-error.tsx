"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Erro global capturado:", error);
  }, [error]);

  return (
    <html lang="pt-BR" data-theme="light">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f3f7fa",
          fontFamily: "system-ui, sans-serif",
          color: "#063963",
          padding: "1.5rem",
        }}
      >
        <div
          style={{
            maxWidth: "28rem",
            textAlign: "center",
            background: "#fff",
            borderRadius: "0.75rem",
            padding: "2.5rem 1.5rem",
            boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
          }}
        >
          <span
            aria-hidden="true"
            style={{
              display: "inline-grid",
              placeItems: "center",
              width: "3.5rem",
              height: "3.5rem",
              borderRadius: "1rem",
              background: "#fee4e2",
              color: "#d92d20",
              marginBottom: "1rem",
            }}
          >
            <AlertTriangle style={{ width: "1.75rem", height: "1.75rem" }} />
          </span>
          <h2 style={{ fontSize: "1.125rem", fontWeight: 700, margin: "0 0 0.5rem" }}>
            Erro inesperado
          </h2>
          <p style={{ fontSize: "0.875rem", color: "#475467", lineHeight: 1.6, margin: "0 0 1rem" }}>
            A aplicação encontrou um erro crítico e não pôde continuar. Tente
            recarregar a página. Se o problema persistir, limpe os dados do
            navegador ou contate o suporte.
          </p>
          {error.digest && (
            <p style={{ fontSize: "0.75rem", color: "#98a2b3", marginBottom: "1rem" }}>
              Código do erro:{" "}
              <code style={{ fontFamily: "monospace" }}>{error.digest}</code>
            </p>
          )}
          <button
            type="button"
            onClick={reset}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              background: "#064678",
              color: "#fff",
              border: "none",
              borderRadius: "0.5rem",
              padding: "0.5rem 1rem",
              fontSize: "0.875rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RefreshCw style={{ width: "1rem", height: "1rem" }} />
            Tentar novamente
          </button>
        </div>
      </body>
    </html>
  );
}
