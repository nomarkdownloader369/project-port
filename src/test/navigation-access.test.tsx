import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ roles: vi.fn(), session: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  auth: {
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    getSession: mocks.session,
  },
  from: () => ({ select: () => ({ eq: mocks.roles }) }),
} }));
import { useAuth } from "@/lib/auth";

afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe("Administration navigation role gate", () => {
  it("does not grant moderator access to an ordinary signed-in account", async () => {
    mocks.session.mockResolvedValue({ data: { session: { user: { id: "ordinary-member" } } } });
    mocks.roles.mockResolvedValue({ data: [{ role: "user" }] });
    const { result } = renderHook(useAuth);
    await waitFor(() => expect(mocks.roles).toHaveBeenCalledWith("user_id", "ordinary-member"));
    expect(result.current.isMod).toBe(false);
    expect(result.current.isAdmin).toBe(false);
  });
  it.each(["admin", "moderator"])("retains existing %s access", async role => {
    mocks.session.mockResolvedValue({ data: { session: { user: { id: "existing-staff" } } } });
    mocks.roles.mockResolvedValue({ data: [{ role }] });
    const { result } = renderHook(useAuth);
    await waitFor(() => expect(result.current.isMod).toBe(true));
    expect(result.current.isAdmin).toBe(role === "admin");
  });
  it("does not grant Studio access while roles are pending", async () => {
    mocks.session.mockResolvedValue({ data: { session: { user: { id: "pending" } } } });
    mocks.roles.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(useAuth);
    await waitFor(() => expect(result.current.user?.id).toBe("pending"));
    expect(result.current.isAdmin).toBe(false);
  });
  it("fails closed on a failed role lookup", async () => {
    mocks.session.mockResolvedValue({ data: { session: { user: { id: "failed" } } } });
    mocks.roles.mockResolvedValue({ data: [{ role: "admin" }], error: new Error("Unavailable") });
    const { result } = renderHook(useAuth);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isAdmin).toBe(false);
  });
  it("denies Studio access when signed out", async () => {
    mocks.session.mockResolvedValue({ data: { session: null } });
    const { result } = renderHook(useAuth);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isAdmin).toBe(false);
    expect(mocks.roles).not.toHaveBeenCalled();
  });
});