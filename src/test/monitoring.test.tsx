import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminMonitoring } from "@/components/AdminMonitoring";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("Disconnected Monitoring", () => {
  it.each(["Alert only", "Temporarily hide unavailable videos", "Automatically hide confirmed unavailable videos"])("keeps %s local without hiding or deleting videos", label => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const save = vi.spyOn(Storage.prototype, "setItem");
    render(<AdminMonitoring onBack={() => {}} />);
    expect(screen.getByRole("radio", { name: "Alert only" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: label }));
    expect(screen.getByRole("radio", { name: label })).toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Check Now" }));
    expect(screen.getByRole("table", { name: "Monitored videos" }).querySelectorAll('[role="row"]')).toHaveLength(4);
    expect(screen.getAllByText("Not checked")).toHaveLength(3);
    expect(fetch).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });
});