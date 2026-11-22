import { renderHook, waitFor, act, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ callback: undefined as undefined | ((event: string, session: any) => void), role: vi.fn(), getSession: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  auth: {
    onAuthStateChange: (callback: typeof mocks.callback) => { mocks.callback = callback; return { data: { sub: undefined, subscription: { unsubscribe: vi.fn() } } }; },
    getSession: mocks.getSession,
  },
  from: () => ({ select: () => ({ eq: mocks.role }) }),
} }));
import { useAuth } from "@/lib/auth";
afterEach(cleanup);
describe("Account readiness", () => {
  it("enables publishing while moderator roles are still loading and defers auth callback queries", async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null } });
    mocks.role.mockImplementation(() => new Promise(() => {}));
    const { result } = renderHook(useAuth);
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => { mocks.callback?.("SIGNED_IN", { user: { id: "test-user" } }); });
    expect(mocks.role).not.toHaveBeenCalled();
    await waitFor(() => expect(result.current.user?.id).toBe("test-user"));
    expect(result.current.loading).toBe(false);
    expect(result.current.isMod).toBe(false);
  });
});