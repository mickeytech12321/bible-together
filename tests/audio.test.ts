import {describe,expect,it} from 'vitest';
import {audioChapterCount,chapterAudioUrl,formatTime,hasChapterAudio,pickVoice} from '../src/lib/audio';
describe('chapter audio map',()=>{
 it('covers the 66-book canon',()=>{expect(audioChapterCount()).toBe(1189)});
 it('resolves known chapters',()=>{
  expect(chapterAudioUrl('GEN',1)).toContain('Genesis');
  expect(chapterAudioUrl('PSA',23)).toContain('Psalms');
  expect(chapterAudioUrl('REV',22)).toContain('Revelations');
 });
 it('has no audio for deuterocanon or Psalm 151',()=>{
  expect(hasChapterAudio('TOB',1)).toBe(false);
  expect(hasChapterAudio('PSA',151)).toBe(false);
  expect(hasChapterAudio('GEN',51)).toBe(false);
 });
});
describe('formatTime',()=>{
 it('formats minutes and seconds',()=>{expect(formatTime(65)).toBe('1:05');expect(formatTime(0)).toBe('0:00');expect(formatTime(NaN)).toBe('0:00')});
});
describe('pickVoice',()=>{
 it('prefers a matching language voice',()=>{
  const voices=[{lang:'fr-FR',default:false},{lang:'ar-EG',default:false},{lang:'en-US',default:true}] as SpeechSynthesisVoice[];
  expect(pickVoice('ar',voices)?.lang).toBe('ar-EG');
  expect(pickVoice('en',voices)?.lang).toBe('en-US');
 });
});
