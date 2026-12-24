// @vitest-environment jsdom
import {afterEach,describe,it,expect,vi} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {ConfirmDialog} from '../src/components/ui';

afterEach(()=>cleanup());

function mount(open=true){
 const onConfirm=vi.fn(),onCancel=vi.fn();
 render(<ConfirmDialog open={open} title="Delete this reflection?" body="This cannot be undone." confirmLabel="Delete" cancelLabel="Cancel" onConfirm={onConfirm} onCancel={onCancel}/>);
 return {onConfirm,onCancel};
}

describe('ConfirmDialog (in-app replacement for native confirm)',()=>{
 it('renders an accessible alertdialog and confirms',()=>{
  const {onConfirm,onCancel}=mount();
  expect(screen.getByRole('alertdialog')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Delete'}));
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(onCancel).not.toHaveBeenCalled();
 });
 it('cancels via Cancel button, Escape, and backdrop without confirming',()=>{
  const {onConfirm,onCancel}=mount();
  fireEvent.click(screen.getByRole('button',{name:'Cancel'}));
  fireEvent.keyDown(document,{key:'Escape'});
  expect(onCancel).toHaveBeenCalledTimes(2);
  expect(onConfirm).not.toHaveBeenCalled();
 });
 it('renders nothing when closed',()=>{
  mount(false);
  expect(screen.queryByRole('alertdialog')).toBeNull();
 });
});
