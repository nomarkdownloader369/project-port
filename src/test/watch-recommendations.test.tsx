import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const state = vi.hoisted(() => ({ id: "1" }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options, useParams: () => ({ id: state.id }) }),
  useNavigate: () => vi.fn(),
  Link: ({ children }: any) => <a>{children}</a>,
}));
vi.mock("@/components/Layout", () => ({ Page: ({ children }: any) => <main>{children}</main>, SectionTitle: ({ children }: any) => <h2>{children}</h2> }));
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/lib/videos", async importOriginal => ({ ...await importOriginal<any>(), fetchApproved: async () => [] }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: vi.fn() } }));
vi.mock("@/components/VideoCard", () => ({ QualityBadge: () => null, VideoGrid: ({ videos }: any) => <div aria-label="Related video results">{videos.map((v: any) => <span key={v.id}>{v.id}</span>)}</div> }));
import { Route } from "@/routes/video.$id";

afterEach(() => { cleanup(); state.id = "1"; });
function watch() {
  const Component = (Route as any).options.component;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return { Component, client, ...render(<QueryClientProvider client={client}><Component /></QueryClientProvider>) };
}
describe("Watching recommendations", () => {
  it("shows related videos by default and opens Up next only on request", () => {
    watch();
    expect(screen.queryByRole("complementary", { name: "Up next videos" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Related video results")).toHaveTextContent("2");
    fireEvent.click(screen.getByRole("button", { name: /^Up next$/ }));
    expect(screen.getByRole("complementary", { name: "Up next videos" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Close up next" }));
    expect(screen.queryByRole("complementary", { name: "Up next videos" })).not.toBeInTheDocument();
  });
  it("closes Up next when navigating to another video", async () => {
    const { Component, client, rerender } = watch();
    fireEvent.click(screen.getByRole("button", { name: /^Up next$/ }));
    state.id = "2";
    rerender(<QueryClientProvider client={client}><Component /></QueryClientProvider>);
    await waitFor(() => expect(screen.queryByRole("complementary", { name: "Up next videos" })).not.toBeInTheDocument());
  });
});