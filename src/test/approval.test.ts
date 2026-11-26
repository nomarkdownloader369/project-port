import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  let validate = (value: unknown) => value;
  const builder = {
    middleware: () => builder,
    inputValidator: (fn: typeof validate) => { validate = fn; return builder; },
    handler: (fn: (input: unknown) => unknown) => (input: { data: unknown; context: unknown }) => fn({ ...input, data: validate(input.data) }),
  };
  return builder;
} }));
import { approveVideos, approveVideoIdsSchema } from "@/lib/moderation.functions";

const id = "00000000-0000-4000-8000-000000000001";
// Exercise the real handler with a mocked authenticated context; SQL tests cover database roles.
const call = approveVideos as unknown as (input: { data: unknown; context: { supabase: { rpc: typeof mocks.rpc }; userId: string } }) => Promise<{ approved: number }>;
const input = () => ({ data: { videoIds: [id] }, context: { supabase: { rpc: mocks.rpc }, userId: "admin-user" } });
beforeEach(() => mocks.rpc.mockReset());
describe("Individual administrator approval", () => {
  it.each(["moderator", "user", "scheduled job", "AI", "automation"])("rejects %s without an administrator role", async () => {
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    await expect(call(input())).rejects.toThrow("Only an administrator");
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(mocks.rpc).toHaveBeenCalledWith("has_role", { _user_id: "admin-user", _role: "admin" });
  });
  it("fails closed when the role check fails", async () => {
    mocks.rpc.mockResolvedValue({ data: true, error: { message: "unavailable" } });
    await expect(call(input())).rejects.toThrow("Only an administrator");
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
  });
  it("approves one video via the guarded RPC only after administrator verification", async () => {
    mocks.rpc.mockResolvedValueOnce({ data: true, error: null }).mockResolvedValueOnce({ data: 1, error: null });
    expect(await call(input())).toEqual({ approved: 1 });
    expect(mocks.rpc).toHaveBeenNthCalledWith(2, "approve_videos", { _video_ids: [id] });
  });
  it("does not report success if database approval fails", async () => {
    mocks.rpc.mockResolvedValueOnce({ data: true, error: null }).mockResolvedValueOnce({ data: null, error: { message: "denied" } });
    await expect(call(input())).rejects.toThrow("Approval failed");
  });
  it("requires individual approval rather than bulk approval", () => {
    expect(approveVideoIdsSchema.safeParse({ videoIds: [id, id] }).success).toBe(false);
    expect(approveVideoIdsSchema.safeParse({ videoIds: [id] }).success).toBe(true);
  });
  it("rejects empty and invalid video IDs", () => {
    expect(approveVideoIdsSchema.safeParse({ videoIds: [] }).success).toBe(false);
    expect(approveVideoIdsSchema.safeParse({ videoIds: ["invalid"] }).success).toBe(false);
  });
});