import { beforeEach, expect, it, vi } from "vitest";
const mocks=vi.hoisted(()=>({rpc:vi.fn(),read:vi.fn(),auth:{},middlewares:[] as unknown[]}));
vi.mock("@/integrations/supabase/auth-middleware",()=>({requireSupabaseAuth:mocks.auth}));
vi.mock("@tanstack/react-start/server",()=>({setResponseHeader:vi.fn()}));
vi.mock("@/lib/cloudfam.server",()=>({readCloudFamFiles:mocks.read}));
vi.mock("@tanstack/react-start",()=>({createServerFn:()=>{
 let validate=(x:unknown)=>x;
 const builder={middleware:(m:unknown[])=>{mocks.middlewares.push(...m);return builder;},inputValidator:(fn:typeof validate)=>{validate=fn;return builder;},handler:(fn:(x:unknown)=>unknown)=>(x:{data?:unknown;context:unknown})=>fn({...x,data:validate(x.data)})};return builder;
}}));
import {listCloudFamFiles,testCloudFamConnection} from "@/lib/cloudfam.functions";
const context=()=>({userId:"staff",supabase:{rpc:mocks.rpc}});
const list=listCloudFamFiles as unknown as (x:{data:unknown;context:ReturnType<typeof context>})=>Promise<{ok:boolean}>;
const test=testCloudFamConnection as unknown as (x:{context:ReturnType<typeof context>})=>Promise<{ok:boolean}>;
beforeEach(()=>{mocks.rpc.mockReset();mocks.read.mockReset();});
it("both actions register verified-session middleware",()=>{expect(mocks.middlewares).toEqual([mocks.auth,mocks.auth]);});
it.each(["moderator","user","automation"])("denies %s before reading provider files",async()=>{
 mocks.rpc.mockResolvedValue({data:false,error:null});
 expect((await list({data:{page:1,limit:20},context:context()})).ok).toBe(false);
 expect((await test({context:context()})).ok).toBe(false);expect(mocks.read).not.toHaveBeenCalled();
 expect(mocks.rpc).toHaveBeenCalledWith("has_role",{_user_id:"staff",_role:"admin"});
});
it("fails closed on role lookup errors",async()=>{
 mocks.rpc.mockResolvedValue({data:true,error:{message:"offline"}});
 expect((await list({data:{page:1,limit:20},context:context()})).ok).toBe(false);expect(mocks.read).not.toHaveBeenCalled();
});
it("administrator listing and connection test only read files",async()=>{
 mocks.rpc.mockResolvedValue({data:true,error:null});mocks.read.mockResolvedValue({ok:true,files:{data:[],pagination:{total:0,page:1,limit:20,total_pages:0}}});
 expect((await list({data:{page:2,limit:20},context:context()})).ok).toBe(true);expect(mocks.read).toHaveBeenCalledWith(2,20);
 expect((await test({context:context()})).ok).toBe(true);expect(mocks.read).toHaveBeenLastCalledWith(1,1);
});
