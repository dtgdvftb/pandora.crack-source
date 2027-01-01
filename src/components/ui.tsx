"use client";
import { createContext, ReactNode, useContext, useState } from "react";
import type { State } from "@/game/state";
import type { Args } from "@/game/actions";

export type Ctx = {
  s: State; busy: boolean; go: (page: string) => void;
  act: (type: string, args?: Args, quiet?: boolean) => Promise<{ state: State; data?: unknown } | null>;
};
export const GameCtx = createContext<Ctx | null>(null);
export const useGame = () => useContext(GameCtx)!;

export function Btn({ type, args, children, gold, disabled, className = "", onClick }: {
  type?: string; args?: Args; children: ReactNode; gold?: boolean; disabled?: boolean; className?: string; onClick?: () => void;
}) {
  const { act, busy } = useGame();
  return (
    <button className={`btn ${gold ? "btn-gold" : ""} ${className}`} disabled={disabled || (!!type && busy)}
      onClick={() => { onClick?.(); if (type) act(type, args); }}>
      {children}
    </button>
  );
}

export const H = ({ children }: { children: ReactNode }) => <h3 className="mt-5 mb-2 text-base font-bold text-amber-300">{children}</h3>;
export const Grid = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{children}</div>;
export const Note = ({ children }: { children: ReactNode }) => <p className="sub my-2">{children}</p>;

export function Card({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="card flex flex-col gap-1">
      <b className="text-amber-200">{title}</b>
      {sub && <div className="sub">{sub}</div>}
      {children && <div className="mt-auto flex flex-wrap gap-1.5 pt-1.5">{children}</div>}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }: { tabs: string[]; value: string; onChange: (t: string) => void }) {
  return (
    <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
      {tabs.map((t) => <button key={t} className={`btn shrink-0 ${t === value ? "btn-gold" : ""}`} onClick={() => onChange(t)}>{t}</button>)}
    </div>
  );
}

export function useTabs(tabs: string[]) {
  const [tab, setTab] = useState(tabs[0]);
  return [tab, <Tabs key="tabs" tabs={tabs} value={tab} onChange={setTab} />] as const;
}
