import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ signIn: vi.fn() }));
vi.mock("@/integrations/lovable", () => ({ lovable: { auth: { signInWithOAuth: mocks.signIn } } }));
import { GoogleButton } from "@/components/Form";

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("Google sign-in failure recovery", () => {
  it("uses the managed Google flow and same-origin public return URL", async () => {
    mocks.signIn.mockResolvedValue({ error: new Error("Popup was blocked") });
    render(<GoogleButton />);
    fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
    await waitFor(() => expect(mocks.signIn).toHaveBeenCalledWith("google", { redirect_uri: window.location.origin }));
    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeEnabled();
  });

  it("recovers from a thrown connection error and allows another attempt", async () => {
    mocks.signIn.mockRejectedValue(new Error("Connection unavailable"));
    render(<GoogleButton />);
    fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
    await waitFor(() => expect(mocks.signIn).toHaveBeenCalledTimes(2));
  });
});