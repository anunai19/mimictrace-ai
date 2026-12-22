import { createContext, useContext, useState, type ReactNode } from "react";
import type { Analysis } from "@/lib/mimic/api";
const Context = createContext<{
  analysis: Analysis | null;
  setAnalysis: (value: Analysis | null) => void;
} | null>(null);
export function AnalysisProvider({ children }: { children: ReactNode }) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  return <Context.Provider value={{ analysis, setAnalysis }}>{children}</Context.Provider>;
}
export function useAnalysis() {
  const context = useContext(Context);
  if (!context) throw new Error("Analysis provider missing.");
  return context;
}
