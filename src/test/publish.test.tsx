import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const mocks = vi.hoisted(() => ({ insert: vi.fn(), auth: { user: { id: "test-user" }, loading: false } }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  Link: ({ to, children, ...props }: any) => <a href={to} {...props}>{children}</a>,
}));
vi.mock("@/components/Layout", () => ({ Page: ({ children }: any) => <div>{children}</div> }));
vi.mock("@/lib/auth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert: mocks.insert }) } }));
import { Route } from "@/routes/upload";

function openForm() {
  const Component = (Route as any).options.component;
  render(<QueryClientProvider client={new QueryClient()}><Component /></QueryClientProvider>);
}
afterEach(cleanup);
beforeEach(() => { mocks.insert.mockReset(); mocks.insert.mockResolvedValue({ error: null }); });
describe("Publication submission", () => {
  it("keeps the button actionable and explains missing fields", async () => {
    openForm();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Add a title with at least 3 characters.");
    fireEvent.change(screen.getByRole("textbox", { name: /Title/ }), { target: { value: "Review video" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Add an iframe embed code");
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("submits only the parsed player URL and confirms review", async () => {
    openForm();
    fireEvent.change(screen.getByRole("textbox", { name: /Title/ }), { target: { value: "Review video" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.change(screen.getByRole("textbox", { name: /Embed code/ }), { target: { value: '<iframe src="https://www.youtube.com/embed/aqz-KE-bpKQ"></iframe>' } });
    for (let i = 0; i < 2; i++) fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit for review" }));
    await screen.findByRole("heading", { name: "Submitted for review" });
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: "test-user", embed_url: "https://www.youtube.com/embed/aqz-KE-bpKQ" }));
  });
  it("shows the actual rejection message and enables retry", async () => {
    mocks.insert.mockResolvedValue({ error: { message: "Please confirm your email first." } });
    openForm();
    fireEvent.change(screen.getByRole("textbox", { name: /Title/ }), { target: { value: "Review video" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.change(screen.getByRole("textbox", { name: /Embed code/ }), { target: { value: "https://www.youtube.com/embed/aqz-KE-bpKQ" } });
    for (let i = 0; i < 2; i++) fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit for review" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Please confirm your email first.");
    await waitFor(() => expect(screen.getByRole("button", { name: "Submit for review" })).toBeEnabled());
  });
});