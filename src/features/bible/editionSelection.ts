export type Edition={id:string;name:string;language:'en'|'ar';license:string;license_url:string;publisher:string;source_url:string};
export type Verse={id:string;verse_label:string;verse_order:number;body:string;translation_id:string};
export function chooseEditions(editions:Edition[],verses:Verse[],language:'en'|'ar',preferred=''){
 const ids=new Set(verses.map(v=>v.translation_id));
 const available=editions.filter(e=>e.language===language&&ids.has(e.id));
 return {available,chosen:available.find(e=>e.id===preferred)||available.find(e=>e.id===(language==='en'?'eng-webbe':'arb-vd'))||available[0]};
}
