import test from 'node:test';
import assert from 'node:assert/strict';
import {calendar,eventsFor,eventBrief,statusLabel,dateLabel} from '../src/lib/pilot/community-calendar';
test('calendar entries have valid dates, unique ids, sources and ideas',()=>{
 assert.ok(calendar.length>=90);
 assert.equal(new Set(calendar.map(e=>e.id)).size,calendar.length);
 for(const e of calendar){assert.match(e.date,/^\d{4}-\d{2}-\d{2}$/);assert.ok(e.date<=e.end);assert.ok(e.date>='2026-12-25'&&e.end<='2027-06-30');assert.equal(new URL(e.source).protocol,'https:');assert.ok(e.idea&&e.community);assert.ok(['fixed','scheduled','provisional','tradition'].includes(e.status));}
});
test('Cardiff shows Welsh and Cardiff events, Manchester does not',()=>{
 const cardiff=eventsFor('Cardiff','2027-01-01'),manchester=eventsFor('Manchester','2027-01-01');
 assert.ok(cardiff.some(e=>e.title==="St Dwynwen's Day"));
 assert.ok(cardiff.some(e=>e.title==='Wales vs England'));
 assert.ok(!manchester.some(e=>e.title==='Wales vs England'||e.scope==='Wales'));
 assert.ok(manchester.some(e=>e.title==='Eid al-Fitr'));
 assert.ok(!cardiff.some(e=>e.title==='Urdd Eisteddfod'));
 assert.ok(eventsFor('Newport','2027-01-01').some(e=>e.title==='Urdd Eisteddfod'));
});
test('multiple location names, ongoing events and postcode match',()=>{
 assert.ok(eventsFor('Cardiff; Newport','2027-01-01').some(e=>e.title==='Urdd Eisteddfod'));
 assert.ok(eventsFor('CF10 1AA','2027-01-01').some(e=>e.scope==='Wales'));
 assert.ok(eventsFor('Cardiff','2027-02-28').some(e=>e.title==='Ramadan'));
 assert.equal(eventsFor('Cardiff','2027-07-01').length,0);
});
test('provisional dates and remembrance prompts are safe',()=>{
 const ashura=calendar.find(e=>e.title==='Ashura')!;
 assert.match(statusLabel(ashura),/Provisional/);
 assert.match(eventBrief(ashura,{sector:'grocery',location:'Cardiff'}),/no offer or sales campaign/);
 assert.match(eventBrief(ashura,{sector:'grocery',location:'Cardiff'}),/Never assume dietary certification/);
 const eid=calendar.find(e=>e.title==='Eid al-Fitr')!;
 assert.match(dateLabel(eid),/9 Mar – 10 Mar/);
});
