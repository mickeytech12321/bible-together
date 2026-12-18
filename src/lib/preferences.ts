import {createContext,useContext} from 'react';
export type Lang='en'|'ar';export type Theme='light'|'dark'|'system';
export const Preferences=createContext<{lang:Lang;theme:Theme;setLang:(v:Lang)=>void;setTheme:(v:Theme)=>void}>({lang:'en',theme:'system',setLang:()=>{},setTheme:()=>{}});
export function useText(){const {lang}=useContext(Preferences);return {lang,t:(en:string,ar:string)=>lang==='ar'?ar:en}}
