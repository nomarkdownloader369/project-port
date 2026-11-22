import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isMod, setIsMod] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    let revision = 0;
    const load = async (u: User | null) => {
      if (!alive) return;
      const current = ++revision;
      setUser(u);
      setIsMod(false);
      setIsAdmin(false);
      setLoading(false);
      if (u) {
        const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", u.id);
        if (alive && current === revision) {
          setIsMod(!error && !!data?.some((r) => r.role === "admin" || r.role === "moderator"));
          setIsAdmin(!error && !!data?.some((r) => r.role === "admin"));
        }
      }
    };
    // Do not issue database calls inside the auth callback: it holds the session lock.
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setTimeout(() => { if (alive) void load(s?.user ?? null); }, 0);
    });
    supabase.auth.getSession().then(({ data }) => load(data.session?.user ?? null)).catch(() => { if (alive) setLoading(false); });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);

  return { user, isMod, isAdmin, loading };
}
