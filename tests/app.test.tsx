// @vitest-environment jsdom
import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {render,screen,fireEvent,cleanup,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import App from '../src/app/App';
vi.mock('../src/lib/supabase',()=>({supabase:null,isSupabaseConfigured:false}));
function mount(path='/'){return render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><MemoryRouter initialEntries={[path]}><App/></MemoryRouter></QueryClientProvider>)}
beforeEach(()=>{localStorage.clear();document.documentElement.dataset.theme='light';vi.stubGlobal('matchMedia',vi.fn(()=>({matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()})))});
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
describe('Bible Together shell',()=>{
 it('renders a public landing page',async()=>{mount();expect(await screen.findByText('Read together.')).toBeTruthy();expect(screen.getByText('Get started')).toBeTruthy()});
 it('toggles and persists dark mode across remounts',async()=>{const view=mount();fireEvent.click(screen.getByRole('button',{name:'Toggle dark mode'}));await waitFor(()=>expect(document.documentElement.dataset.theme).toBe('dark'));expect(localStorage.getItem('bt-theme')).toBe('dark');view.unmount();mount();await waitFor(()=>expect(document.documentElement.dataset.theme).toBe('dark'));fireEvent.click(screen.getByRole('button',{name:'Toggle dark mode'}));await waitFor(()=>expect(document.documentElement.dataset.theme).toBe('light'))});
 it('switches Arabic direction and persists language',async()=>{mount();fireEvent.click(screen.getByRole('button',{name:'Switch language'}));await waitFor(()=>expect(document.documentElement.dir).toBe('rtl'));expect(localStorage.getItem('bt-lang')).toBe('ar');expect(screen.getByText('اقرأوا معًا.')).toBeTruthy()});
 it('uses system appearance when requested',async()=>{vi.stubGlobal('matchMedia',()=>({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()}));mount('/settings');await waitFor(()=>expect(document.documentElement.dataset.theme).toBe('dark'));fireEvent.click(screen.getByRole('button',{name:'Light'}));expect(document.documentElement.dataset.theme).toBe('light');fireEvent.click(screen.getByRole('button',{name:'System'}));expect(document.documentElement.dataset.theme).toBe('dark')});
 it('requires authentication on protected group routes',async()=>{mount('/groups');expect(await screen.findByText('Welcome back')).toBeTruthy();expect(screen.getByLabelText('Email address')).toBeTruthy()});
});
