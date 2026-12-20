// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const {rpc,session}=vi.hoisted(()=>({rpc:vi.fn(),session:vi.fn()}));
vi.mock('../src/lib/data',()=>({rpc,client:()=>({auth:{getSession:session}})}));
import {db,cached,enqueue,flush} from '../src/lib/offline';
const online=(value:boolean)=>Object.defineProperty(navigator,'onLine',{configurable:true,value});
beforeEach(async()=>{online(true);await db.queue.clear();await db.cache.clear();rpc.mockReset().mockResolvedValue(null);session.mockReset().mockResolvedValue({data:{session:{user:{id:'a'}}}})});
afterEach(()=>online(true));
describe('offline progress',()=>{
 it('caches a chapter and reads it without a network request',async()=>{const fetcher=vi.fn().mockResolvedValue(['licensed text']);expect(await cached('chapter',fetcher)).toEqual(['licensed text']);online(false);expect(await cached('chapter',fetcher)).toEqual(['licensed text']);expect(fetcher).toHaveBeenCalledTimes(1)});
 it('deduplicates offline completion, syncs only on reconnect',async()=>{online(false);const a=await enqueue('a','j','GEN-1');expect((await enqueue('a','j','GEN-1')).id).toBe(a.id);await flush('a');expect(rpc).not.toHaveBeenCalled();online(true);await flush('a');expect(rpc).toHaveBeenCalledWith('sync_chapter',{p_journey:'j',p_chapter:'GEN-1',p_operation:a.id,p_expected_user:'a'});expect(await db.queue.count()).toBe(0)});
 it('does not send an operation under another signed-in user',async()=>{await enqueue('a','j','GEN-1');session.mockResolvedValue({data:{session:{user:{id:'b'}}}});await flush('a');expect(rpc).not.toHaveBeenCalled();expect(await db.queue.count()).toBe(1)});
 it('retains failed operations and retries with the same ID',async()=>{const a=await enqueue('a','j','GEN-1');rpc.mockRejectedValueOnce(new Error('Network failed'));await flush('a');expect((await db.queue.get(a.id))?.status).toBe('failed');await flush('a');expect(rpc.mock.calls[0]).toEqual(rpc.mock.calls[1]);expect(await db.queue.count()).toBe(0)});
});
