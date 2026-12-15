"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, Presentation, Square } from "lucide-react";

const SLIDE_MS = 18000;
const EVENT_START = "giro:apresentacao-start";
const EVENT_STOP = "giro:apresentacao-stop";

function slides(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>("[data-slide]")];
}

export function ApresentacaoPanorama() {
  const [on, setOn] = useState(false);
  const [paused, setPaused] = useState(false);
  const [index, setIndex] = useState(0);
  const [total, setTotal] = useState(0);
  const [title, setTitle] = useState("");
  const timer = useRef<number | null>(null);
  const indexRef = useRef(0);

  const stopTimer = useCallback(() => {
    if (timer.current) {
      window.clearInterval(timer.current);
      timer.current = null;
    }
  }, []);

  const show = useCallback((i: number) => {
    const list = slides();
    if (!list.length) return;
    const next = ((i % list.length) + list.length) % list.length;
    indexRef.current = next;
    setIndex(next);
    setTotal(list.length);
    setTitle(list[next].getAttribute("data-slide") || `Seção ${next + 1}`);
    list.forEach((el, idx) => {
      el.toggleAttribute("data-slide-active", idx === next);
    });
    window.scrollTo({ top: 0, behavior: "instant" });
    const panel = list[next];
    panel.scrollTop = 0;
  }, []);

  const startTimer = useCallback(() => {
    stopTimer();
    timer.current = window.setInterval(() => {
      show(indexRef.current + 1);
    }, SLIDE_MS);
  }, [show, stopTimer]);

  const stop = useCallback(async () => {
    stopTimer();
    setOn(false);
    setPaused(false);
    document.documentElement.classList.remove("giro-presenting");
    slides().forEach((el) => el.removeAttribute("data-slide-active"));
    window.dispatchEvent(new Event(EVENT_STOP));
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        /* ignore */
      }
    }
  }, [stopTimer]);

  const start = useCallback(async () => {
    window.dispatchEvent(new Event(EVENT_START));
    document.documentElement.classList.add("giro-presenting");
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      /* ignore */
    }
    setOn(true);
    setPaused(false);
    window.setTimeout(() => {
      show(0);
      startTimer();
    }, 200);
  }, [show, startTimer]);

  useEffect(() => {
    if (!on) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        void stop();
      } else if (event.key === "ArrowRight" || event.key === " ") {
        event.preventDefault();
        show(indexRef.current + 1);
        if (!paused) startTimer();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        show(indexRef.current - 1);
        if (!paused) startTimer();
      } else if (event.key === "p" || event.key === "P") {
        setPaused((value) => !value);
      }
    };
    const onFs = () => {
      if (!document.fullscreenElement && on) void stop();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [on, paused, show, startTimer, stop]);

  useEffect(() => {
    if (!on) return;
    if (paused) stopTimer();
    else startTimer();
  }, [on, paused, startTimer, stopTimer]);

  useEffect(() => () => {
    stopTimer();
    document.documentElement.classList.remove("giro-presenting");
  }, [stopTimer]);

  if (!on) {
    return (
      <button
        type="button"
        onClick={() => void start()}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-navy-900 px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-navy-800"
        aria-label="Iniciar apresentação em tela cheia, uma seção por slide"
      >
        <Presentation size={16} aria-hidden="true" />
        Apresentação
      </button>
    );
  }

  return (
    <div
      className="fixed inset-x-0 bottom-3 z-[70] mx-auto flex w-[min(960px,calc(100%-1.5rem))] flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-pop"
      role="region"
      aria-label="Controles da apresentação"
    >
      <p className="min-w-0 flex-1 text-[13px] font-semibold text-navy-900">
        {index + 1}/{total} · {title}
      </p>
      <div className="flex items-center gap-2">
        <button type="button" className="btn-slide" onClick={() => show(indexRef.current - 1)} aria-label="Seção anterior">
          <ChevronLeft size={18} />
        </button>
        <button
          type="button"
          className="btn-slide"
          onClick={() => setPaused((value) => !value)}
          aria-label={paused ? "Retomar apresentação" : "Pausar apresentação"}
        >
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
        <button type="button" className="btn-slide" onClick={() => show(indexRef.current + 1)} aria-label="Próxima seção">
          <ChevronRight size={18} />
        </button>
        <button
          type="button"
          onClick={() => void stop()}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-[12.5px] font-semibold text-navy-900"
          aria-label="Encerrar apresentação"
        >
          <Square size={14} aria-hidden="true" />
          Sair
        </button>
      </div>
    </div>
  );
}

export const APRESENTACAO_EVENTS = { start: EVENT_START, stop: EVENT_STOP };
