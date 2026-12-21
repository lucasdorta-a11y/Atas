"use client";

import { useEffect } from "react";

/**
 * Componente de auditoria de acessibilidade para desenvolvimento.
 * Integra @axe-core/react para detectar violações WCAG em tempo real.
 * Apenas ativo em modo de desenvolvimento.
 */
export function A11yAudit() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      import("@axe-core/react")
        .then((axe) => {
          const React = require("react");
          const ReactDOM = require("react-dom");
          axe.default(React, ReactDOM, 1000);
        })
        .catch((error) => {
          console.warn("Não foi possível carregar @axe-core/react:", error);
        });
    }
  }, []);

  return null;
}
