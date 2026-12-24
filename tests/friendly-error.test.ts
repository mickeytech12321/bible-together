import {describe,it,expect} from 'vitest';
import {friendlyErrorMessage} from '../src/components/ui';
const t=(en:string)=>en;
describe('friendly error messages',()=>{
 it('never exposes raw backend errors',()=>{
  expect(friendlyErrorMessage(new Error("Could not embed because more than one relationship was found for 'reflections' and 'profiles'"),t)).toBe('Something went wrong on our side. Please try again.');
  expect(friendlyErrorMessage(new Error('permission denied for table profiles'),t)).toBe('Something went wrong on our side. Please try again.');
  expect(friendlyErrorMessage(new Error('duplicate key value violates unique constraint'),t)).toBe('Something went wrong on our side. Please try again.');
 });
 it('maps known auth errors to guidance',()=>{
  expect(friendlyErrorMessage(new Error('Invalid login credentials'),t)).toBe('Email or password is incorrect.');
  expect(friendlyErrorMessage(new Error('Passwords do not match'),t)).toBe('Passwords do not match.');
  expect(friendlyErrorMessage(new Error('Failed to fetch'),t)).toBe('Connection problem. Check your internet and try again.');
  expect(friendlyErrorMessage(new Error('Email not confirmed'),t)).toBe('Please confirm your email first, then sign in.');
  expect(friendlyErrorMessage(new Error('email rate limit exceeded'),t)).toBe('Too many attempts. Please wait a little and try again.');
  expect(friendlyErrorMessage(new Error('Email address not authorized'),t)).toContain('could not send email');
  expect(friendlyErrorMessage(new Error('Auth session missing!'),t)).toContain('expired');
  expect(friendlyErrorMessage(new Error('Password should be at least 10 characters'),t)).toContain('at least 10');
 });
 it('passes through short app messages',()=>{
  expect(friendlyErrorMessage('Invitation unavailable',t)).toBe('Invitation unavailable');
  expect(friendlyErrorMessage('',t)).toBe('');
 });
});
