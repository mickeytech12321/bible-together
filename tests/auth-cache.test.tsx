// @vitest-environment jsdom
import {describe,it,expect,vi} from 'vitest';
import {render,waitFor,cleanup} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
const {getSession,onAuthStateChange}=vi.hoisted(()=>({getSession:vi.fn(),onAuthStateChange:vi.fn()}));
vi.mock('../src/lib/supabase',()=>({supabase:{auth:{getSession,onAuthStateChange}}}));
import {AuthProvider} from '../src/features/auth/context';
describe('auth initialization',()=>{
 it('preserves public queries when initial anonymous session arrives; clears private data on sign out',async()=>{
  getSession.mockResolvedValue({data:{session:null}});
  let emit:(event:string,s:null)=>void=()=>{};
  onAuthStateChange.mockImplementation(cb=>{emit=cb;return {data:{subscription:{unsubscribe:vi.fn()}}}});
  const q=new QueryClient();q.setQueryData(['canon'],['catalog']);q.setQueryData(['groups','old-user'],['private']);
  render(<QueryClientProvider client={q}><AuthProvider><div>Reader</div></AuthProvider></QueryClientProvider>);
  await waitFor(()=>expect(onAuthStateChange).toHaveBeenCalled());
  emit('INITIAL_SESSION',null);
  expect(q.getQueryData(['canon'])).toEqual(['catalog']);
  emit('SIGNED_OUT',null);
  expect(q.getQueryData(['canon'])).toEqual(['catalog']);
  expect(q.getQueryData(['groups','old-user'])).toBeUndefined();
  cleanup();
 });
});
