import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readCloudFamFiles } from "@/lib/cloudfam.server";
import { cloudFamFilesSchema, cloudFamPageInput } from "@/lib/cloudfam";
const request = vi.fn();
const file = { id: 1042, original_filename: "project_archive.zip", file_size_bytes: 15482000, download_count: 89, short_url_id: "a9f81x", download_url: "https://cloudfam.io/a9f81x", status: "active", uploaded_at: "2026-08-16 14:10:00" };
const payload = (data = [file]) => ({ success: true, data, pagination: { total: data.length, page: 1, limit: 20, total_pages: data.length ? 1 : 0 } });
beforeEach(() => { vi.stubEnv("CLOUDFAM_API_KEY", "synthetic-test-credential"); vi.stubGlobal("fetch", request); request.mockReset(); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe("CloudFam read-only API", () => {
 it("uses only official GET /files with header auth and pagination, with redirects disabled", async () => {
  request.mockResolvedValue(new Response(JSON.stringify(payload())));
  const result = await readCloudFamFiles(2,20);
  const args = request.mock.calls[0]; if (!args) throw new Error("No request");
  expect(String(args[0])).toBe("https://cloudfam.io/api/v3/files?page=2&limit=20&status=all");
  expect(args[1]).toMatchObject({ method: "GET", redirect: "manual", cache: "no-store", headers: { "X-API-Key": "synthetic-test-credential" } });
  expect(result.ok).toBe(true);
  if (result.ok) expect(result.files.data[0]).toMatchObject({ id:1042, short_url_id:"a9f81x", original_filename:"project_archive.zip", download_url:null });
 });
 it("accepts the documented empty-account schema with zero total pages", async () => {
  request.mockResolvedValue(new Response(JSON.stringify(payload([]))));
  const result=await readCloudFamFiles(1,20); expect(result.ok).toBe(true);
  if(result.ok) expect(result.files.data).toEqual([]);
 });
 it.each([401,403])("handles invalid credentials (%s) without forwarding provider errors", async status => {
  request.mockResolvedValue(new Response("synthetic-test-credential",{status}));
  expect(await readCloudFamFiles(1,20)).toEqual({ok:false,error:"CloudFam rejected the API key or its permissions. Check your CloudFam API settings."});
 });
 it("does not call CloudFam without a configured secret", async () => {
  vi.stubEnv("CLOUDFAM_API_KEY",""); expect((await readCloudFamFiles(1,20)).ok).toBe(false); expect(request).not.toHaveBeenCalled();
 });
 it.each([429,500,302])("handles provider status %s safely", async status => {
  request.mockResolvedValue(new Response("private provider error",{status})); expect((await readCloudFamFiles(1,20)).ok).toBe(false);
 });
 it("does not forward thrown network details",async()=>{
  request.mockRejectedValue(new Error("synthetic-test-credential"));
  expect(await readCloudFamFiles(1,20)).toEqual({ok:false,error:"CloudFam could not be reached or timed out. Please try again."});
 });
 it("rejects malformed successful responses rather than guessing legacy schema",async()=>{
  request.mockResolvedValue(new Response(JSON.stringify({status:200,result:[]}))); expect((await readCloudFamFiles(1,20)).ok).toBe(false);
 });
 it("strips undocumented fields and redacts an echoed credential",async()=>{
  request.mockResolvedValue(new Response(JSON.stringify(payload([{...file,original_filename:"synthetic-test-credential"}]))));
  const result=await readCloudFamFiles(1,20); if(!result.ok) throw new Error("Expected success");
  expect(result.files.data[0]?.original_filename).toBe("[redacted]");
  expect(cloudFamFilesSchema.parse({...payload(),api_key:"extra"})).not.toHaveProperty("api_key");
 });
 it("validates pagination before calls",()=>{
  expect(cloudFamPageInput.safeParse({page:0,limit:20}).success).toBe(false);
  expect(cloudFamPageInput.safeParse({page:1,limit:51}).success).toBe(false);
  expect(cloudFamPageInput.safeParse({page:2,limit:20}).success).toBe(true);
 });
});
