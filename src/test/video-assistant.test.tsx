import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminVideoAssistant } from "@/components/AdminVideoAssistant";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Video Assistant local-only preparation", () => {
  it("loads selectable placeholders without accessing files or preparing or publishing videos", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    render(<AdminVideoAssistant onBack={() => {}} />);
    const prepare = screen.getByRole("button", { name: "Prepare Selected Videos" });
    expect(prepare).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Load Videos" }));
    expect(screen.getAllByRole("checkbox")).toHaveLength(4);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select CloudFam video 01" }));
    expect(prepare).toBeEnabled();
    fireEvent.click(prepare);
    expect(screen.getByRole("status").textContent).toContain("nothing was prepared or published");
    expect(fetch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all placeholder videos" }));
    expect(screen.getByText("3 of 3 selected")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all placeholder videos" }));
    expect(prepare).toBeDisabled();
  });
});