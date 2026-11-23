import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminAutomation } from "@/components/AdminAutomation";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const titles = ["Scheduled CloudFam monitoring", "Video preparation tracking", "Unavailable video alerts", "Pending video review reminders"];

describe("UI-only Automation safety", () => {
  it.each(titles)("keeps %s toggles and checks disconnected", title => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const save = vi.spyOn(Storage.prototype, "setItem");
    render(<AdminAutomation onBack={() => {}} />);
    const task = within(screen.getByRole("article", { name: title }));
    const toggle = task.getByRole("switch");
    expect(toggle).not.toBeChecked();
    expect(task.getByRole("button", { name: "Preview check" })).toBeDisabled();
    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
    fireEvent.click(task.getByRole("button", { name: "Preview check" }));
    expect(screen.getByRole("list", { name: "Task history entries" }).children).toHaveLength(2);
    fireEvent.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(fetch).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it("requires explicit confirmation before enabling visibility changes, including re-enabling", () => {
    render(<AdminAutomation onBack={() => {}} />);
    const task = within(screen.getByRole("article", { name: "Unavailable video alerts" }));
    const toggle = task.getByRole("switch");
    fireEvent.change(task.getByRole("combobox", { name: "On unavailable video" }), { target: { value: "hide" } });
    fireEvent.click(toggle);
    expect(toggle).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(toggle).not.toBeChecked();
    fireEvent.click(toggle);
    fireEvent.click(screen.getByRole("button", { name: "Confirm preview setting" }));
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    fireEvent.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(screen.getByRole("dialog")).toBeVisible();
  });

  it("disables the task when its visibility action changes", () => {
    render(<AdminAutomation onBack={() => {}} />);
    const task = within(screen.getByRole("article", { name: "Unavailable video alerts" }));
    fireEvent.click(task.getByRole("switch"));
    fireEvent.change(task.getByRole("combobox", { name: "On unavailable video" }), { target: { value: "hide" } });
    expect(task.getByRole("switch")).not.toBeChecked();
  });

  it("offers no publishing action and never performs content requests even after visibility confirmation", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    render(<AdminAutomation onBack={() => {}} />);
    const task = within(screen.getByRole("article", { name: "Unavailable video alerts" }));
    const actions = task.getByRole("combobox", { name: "On unavailable video" });
    expect(Array.from(actions.querySelectorAll("option"), option => option.value)).toEqual(["alert", "hide"]);
    fireEvent.change(actions, { target: { value: "hide" } });
    fireEvent.click(task.getByRole("switch"));
    fireEvent.click(screen.getByRole("button", { name: "Confirm preview setting" }));
    fireEvent.click(task.getByRole("button", { name: "Preview check" }));
    expect(fetch).not.toHaveBeenCalled();
  });

  it("filters blocked attempts and clears local history", () => {
    render(<AdminAutomation onBack={() => {}} />);
    const task = within(screen.getByRole("article", { name: "Scheduled CloudFam monitoring" }));
    fireEvent.click(task.getByRole("switch"));
    fireEvent.click(task.getByRole("button", { name: "Preview check" }));
    fireEvent.click(screen.getByRole("button", { name: "Errors" }));
    expect(screen.getByRole("list", { name: "Task history entries" }).children).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Clear task history" }));
    expect(screen.queryByRole("list", { name: "Task history entries" })).not.toBeInTheDocument();
  });
});