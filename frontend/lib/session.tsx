"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { api, User } from "@/lib/api";

type AgentContextValue = {
  agent: User | null;
  loading: boolean;
};

const AgentContext = createContext<AgentContextValue>({ agent: null, loading: true });

export function AgentProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const [agent, setAgent] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "loading") return;
    const email = session?.user?.email;
    if (!email) {
      setAgent(null);
      setLoading(false);
      return;
    }
    api
      .users({ search: email, limit: 5 })
      .then((list) => {
        const found = list.find((u) => u.email?.toLowerCase() === email.toLowerCase()) || list[0] || null;
        setAgent(found);
      })
      .catch(() => setAgent(null))
      .finally(() => setLoading(false));
  }, [session, status]);

  return <AgentContext.Provider value={{ agent, loading }}>{children}</AgentContext.Provider>;
}

export function useAgent() {
  return useContext(AgentContext);
}
