import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
const calls = vi.hoisted(() => ({ list: vi.fn(), test: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/cloudfam.functions", () => ({ listCloudFamFiles: calls.list, testCloudFamConnection: calls.test }));
import { AdminVideoAssistant } from "@/components/AdminVideoAssistant";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); calls.list.mockReset(); calls.test.mockReset(); });

describe("Video Assistant local-only preparation", () => {
  it("loads real metadata and keeps preparation and publishing disconnected", async () => {
    calls.list.mockResolvedValue({ ok:true, files:{ data:[{id:1042,original_filename:"project_archive.zip",short_url_id:"a9f81x",file_size_bytes:15482000,download_count:89,status:"active",uploaded_at:"2026-08-16 14:10:00"}],pagination:{total:1,page:1,limit:20,total_pages:1} } });
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    render(<AdminVideoAssistant onBack={() => {}} />);
    const prepare = screen.getByRole("button", { name: "Prepare Selected Videos" });
    expect(prepare).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Load Videos" }));
    await screen.findByText("project_archive.zip");
    expect(calls.list).toHaveBeenCalledWith({data:{page:1,limit:20}});
    expect(screen.getByText("a9f81x")).toBeInTheDocument();
    expect(screen.getByText("15,482,000 bytes")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select project_archive.zip" }));
    expect(prepare).toBeEnabled();
    fireEvent.click(prepare);
    expect(screen.getByRole("status").textContent).toContain("nothing was prepared or published");
    expect(fetch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all files on this page" }));
    expect(prepare).toBeDisabled();
  });
  it("handles empty results and does not offer preparation",async()=>{
    calls.list.mockResolvedValue({ok:true,files:{data:[],pagination:{total:0,page:1,limit:20,total_pages:0}}});
    render(<AdminVideoAssistant onBack={()=>{}} />);fireEvent.click(screen.getByRole("button",{name:"Load Videos"}));
    await screen.findByText("No CloudFam files found");expect(screen.getByRole("button",{name:"Prepare Selected Videos"})).toBeDisabled();
    expect(screen.getByRole("button",{name:"Next"})).toBeDisabled();
  });
  it("paginates through the server action and clears page selections",async()=>{
    const files={data:[{id:1,original_filename:"first.mp4",short_url_id:"code",file_size_bytes:100,download_count:0,status:"active",uploaded_at:"2026-08-16"}],pagination:{total:21,page:1,limit:20,total_pages:2}};
    calls.list.mockResolvedValueOnce({ok:true,files}).mockResolvedValueOnce({ok:true,files:{...files,data:[],pagination:{...files.pagination,page:2}}});
    render(<AdminVideoAssistant onBack={()=>{}} />);fireEvent.click(screen.getByRole("button",{name:"Load Videos"}));await screen.findByText("first.mp4");
    fireEvent.click(screen.getByRole("checkbox",{name:"Select first.mp4"}));fireEvent.click(screen.getByRole("button",{name:"Next"}));
    await screen.findByText("Page 2 of 2");expect(calls.list).toHaveBeenLastCalledWith({data:{page:2,limit:20}});expect(screen.getByRole("button",{name:"Prepare Selected Videos"})).toBeDisabled();
  });
  it("shows connection failures and supports retry",async()=>{
    calls.test.mockResolvedValue({ok:false,message:"CloudFam rejected the API key or its permissions."});
    render(<AdminVideoAssistant onBack={()=>{}} />);fireEvent.click(screen.getByRole("button",{name:"Test Connection"}));
    await screen.findByRole("alert");await waitFor(()=>expect(screen.getByRole("button",{name:"Test Connection"})).toBeEnabled());
    expect(calls.test).toHaveBeenCalledTimes(1);
  });
});