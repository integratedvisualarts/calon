export type Topic={title:string;tone:'positive'|'mixed'|'concern'|'neutral';rows:number[];action:string;campaign:boolean};
export type Feedback={total:number;summary:string;topics:Topic[];period:string;approvedAt:string};
function stop(reason:string):never{throw Error(reason)}
export function feedbackRows(raw:string,csv=false){
 if(raw.length>60000)stop('Split the file into smaller groups or shorten long responses.');
 const lines:string[]=[];
 const s=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 if(!csv)lines.push(...s.split('\n'));
 else{
  let row='',quoted=false,closed=false;
  for(let i=0;i<=s.length;i++){
   const ch=s[i]??'\n';
   if(quoted){
    if(ch!=='"')row+=ch;
    else if(s[i+1]==='"'){row+='"';i++}
    else{quoted=false;closed=true}
   }else if(ch==='\n'){lines.push(row);row='';closed=false}
   else if(ch==='"'&&!row&&!closed)quoted=true;
   else if(ch===','||ch==='"'||closed)stop('Use a single feedback column. Quote comments containing commas.');
   else row+=ch;
  }
  if(quoted||lines.shift()?.trim().toLowerCase()!=='feedback')stop('Use a one-column CSV headed feedback with balanced quotes.');
 }
 const map=new Map<string,string>();
 let count=0;
 for(const line of lines){
  const v=line.replace(/\s+/g,' ').trim();
  if(!v)continue;
  count++;
  if(v.length>800||v.includes('\uFFFD'))stop('Use UTF-8 and no more than 800 characters per response.');
  if(/@|https?:\/\/|(?:\d[ ()+.-]*){8}/i.test(v))stop('Remove contact details, links and long numbers first.');
  const key=v.toLowerCase();
  if(!map.has(key))map.set(key,v);
 }
 const rows=[...map.values()];
 if(rows.length<1||rows.length>150||rows.join('\n').length>30000)stop('Provide 1–150 unique responses, up to 30,000 characters in total.');
 return {rows,count,duplicates:count-rows.length};
}
function clean(x:unknown,max:number){
 if(typeof x!=='string'||!x.trim()||x.length>max||/@|https?:\/\/|(?:\d[ ()+.-]*){8}/i.test(x))stop('Check the text for length and identifying information.');
 return x.trim();
}
export function parseFeedback(value:unknown):Feedback{
 const f=value as Feedback;
 if(!f||!Number.isInteger(f.total)||f.total<1||f.total>150||!Array.isArray(f.topics)||!f.topics.length||f.topics.length>5)stop('No usable themes. Check the feedback and try again.');
 const topics=f.topics.map(t=>{
  if(!t||!['positive','mixed','concern','neutral'].includes(t.tone)||!Array.isArray(t.rows)||!t.rows.length||t.rows.some(n=>!Number.isInteger(n)||n<1||n>f.total))stop('Review evidence could not be verified.');
  return {title:clean(t.title,90),tone:t.tone,action:clean(t.action,420),campaign:t.campaign===true&&t.tone==='positive',rows:[...new Set(t.rows)]};
 });
 return {summary:clean(f.summary,420),total:f.total,topics,period:clean(f.period,80),approvedAt:typeof f.approvedAt==='string'?f.approvedAt:''};
}
