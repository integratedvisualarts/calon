import type {Business} from './config';
export type CalendarEvent={id:string;date:string;end:string;title:string;community:string;scope:string;status:'fixed'|'scheduled'|'provisional'|'tradition';approach:'celebrate'|'respect'|'food'|'footfall';idea:string;source:string};
const sources={hengalan:'https://www.visitpembrokeshire.com/whats-on-listing/hen-galan-new-year',
 uk:'https://www.timeanddate.com/holidays/uk/2027', bank:'https://www.gov.uk/bank-holidays', hindu:'https://panchang.com/london/festivals/2027', hindu2:'https://nidarshanavedh.com/festivals/london/', islam:'https://www.islamic-relief.org.uk/giving/islamic-giving/ramadan/ramadan-timetable/', islamOther:'https://www.timeanddate.com/holidays/uk/2027', jewish:'https://www.hebcal.com/holidays/2027', faith:'https://www.ucl.ac.uk/equality-diversity-inclusion/equality-areas/religion-and-belief-equality/diversity-calendar/diversity-calendar-2026-27', bd:'https://www.timeanddate.com/holidays/bangladesh/2027', india:'https://www.timeanddate.com/holidays/india/2027', pak:'https://www.timeanddate.com/holidays/pakistan/2027', sa:'https://www.timeanddate.com/holidays/saudi-arabia/2027', kw:'https://www.timeanddate.com/holidays/kuwait/2027', jordan:'https://www.timeanddate.com/holidays/jordan/2027', welsh:'https://www.visitcardiff.com/discover/seasons/winter/', music:'https://www.gov.wales/welsh-language-music-day', rugby:'https://www.wru.wales/2026/10/ir-gad-guinness-six-nations-2027-tickets-on-sale/', rugbyAway:'https://www.wru.wales/2026/03/wales-mens-2027-six-nations-fixtures-confirmed/', hay:'https://www.hayfestival.com/hay-on-wye/home', urdd:'https://urdd.cymru/en/the-eisteddfod/eisteddfodbrorwenynen/', pride:'https://pridecymru.com/events/festival/', orthodox:'https://www.aston.ac.uk/about-us/our-impact/inclusive-aston/religious-festival-calendar', lunar:'https://www.timeanddate.com/holidays/china/2027'
} as const;
// date | end (optional) | title | community | scope | status | approach | source key | short idea.
// Scope is a semicolon-separated list of town names, Wales, UK or Global.
const rows=`2026-12-25||Christmas Day|Christian|Global|fixed|celebrate|bank|Share festive greetings or a family meal special.
2026-12-26||Boxing Day|British|UK|fixed|celebrate|bank|Consider a post-Christmas offer.
2026-12-25|2027-01-03|Cardiff Winter Wonderland|Local event|Cardiff|scheduled|footfall|welsh|Highlight warm food and drinks for visitors.
2026-12-31||New Year's Eve|Global celebration|Global|fixed|celebrate|uk|Celebrate the year with a special or thank-you.
2027-01-01||New Year's Day|Global celebration|Global|fixed|celebrate|bank|Welcome customers with a fresh-start message.
2027-01-04|2027-01-05|Isra and Mi'raj|Muslim|Global|provisional|respect|islamOther|Respectfully acknowledge this spiritual occasion.
2027-01-05|2027-01-15|Guru Gobind Singh Jayanti|Sikh|Global|tradition|respect|faith|Check the local gurdwara's date and share a respectful greeting.
2027-01-06||Epiphany|Christian|Global|fixed|respect|orthodox|Acknowledge customers celebrating the Christian feast.
2027-01-07||Orthodox Christmas|Orthodox / Coptic Christian|Global|fixed|celebrate|orthodox|Extend Christmas greetings to Orthodox and Coptic communities.
2027-01-13||Hen Galan|Welsh heritage|Wales|fixed|respect|hengalan|Recognise the old New Year tradition especially in the Gwaun Valley.
2027-01-13||Lohri|Punjabi|Global|tradition|food|india|Highlight seasonal sweets and Punjabi food traditions.
2027-01-14||Makar Sankranti|Hindu|Global|tradition|food|hindu|Highlight suitable sesame sweets and seasonal foods.
2027-01-14|2027-01-17|Pongal|Tamil / Hindu|Global|tradition|food|india|Celebrate the harvest with suitable rice-based foods.
2027-01-14||Magh Bihu|Assamese|Global|tradition|food|india|Highlight rice, coconut and traditional foods.
2027-01-14||Maghi|Sikh|Global|tradition|respect|faith|Respectfully recognise the occasion.
2027-01-22|2027-01-23|Tu Bishvat|Jewish|Global|fixed|food|jewish|Showcase seasonal fruits or nuts with verified suitability.
2027-01-23|2027-01-24|Shab-e-Barat|Muslim|Global|provisional|respect|islamOther|Recognise prayer and remembrance without sales messaging.
2027-01-25||St Dwynwen's Day|Welsh heritage|Wales|fixed|celebrate|welsh|Celebrate the Welsh day of love with thoughtful greetings or gifts.
2027-01-25||Burns Night|Scottish|UK|fixed|celebrate|uk|Acknowledge Scottish heritage with themed favourites.
2027-01-26||Republic Day|Indian|Global|fixed|respect|india|Celebrate Indian heritage with an inclusive greeting.
2027-02-05||Welsh Language Music Day|Welsh heritage|Wales|scheduled|celebrate|music|Celebrate Welsh music and share bilingual content.
2027-02-06||Lunar New Year|East and Southeast Asian|Global|fixed|food|lunar|Highlight family gatherings and suitable festive foods.
2027-02-06||Wales vs France|Rugby|Wales|scheduled|footfall|rugbyAway|Consider match-viewing or takeaway ideas.
2027-02-07|2027-03-09|Ramadan|Muslim|Global|provisional|food|islam|Prepare suitable iftar options and convenient evening meals.
2027-02-09||Pancake Day|British / Christian|UK|fixed|food|uk|Consider pancake specials or ingredient bundles.
2027-02-10||Ash Wednesday|Christian|Global|fixed|respect|uk|Acknowledge the start of Lent and existing meat-free options.
2027-02-11||Saraswati Puja / Vasant Panchami|Hindu / Bengali|Global|tradition|food|india|Share spring greetings or suitable vegetarian food ideas.
2027-02-13||Wales vs Scotland|Rugby|Wales|scheduled|footfall|rugbyAway|Plan takeaway or viewing-day offers if relevant.
2027-02-14||Valentine's Day|Global celebration|Global|fixed|celebrate|uk|Consider a couples' meal or gift bundle.
2027-02-20||Lantern Festival|Chinese|Global|fixed|food|lunar|Celebrate with sharing dishes and festive greetings.
2027-02-20||Wales vs Ireland|Rugby|Cardiff|scheduled|footfall|rugby|Prepare for potential matchday visitors.
2027-02-21||International Mother Language Day|Bangladeshi / Global|Global|fixed|respect|bd|Celebrate linguistic diversity with multilingual messages.
2027-02-22||Saudi Founding Day|Saudi Arabian|Global|fixed|respect|sa|Acknowledge Saudi heritage if relevant to customers.
2027-02-25||Kuwait National Day|Kuwaiti|Global|fixed|respect|kw|Recognise Kuwaiti heritage with a thoughtful greeting.
2027-03-01||St David's Day|Welsh heritage|Wales|fixed|celebrate|uk|Celebrate Welsh heritage with local produce or bilingual greetings.
2027-03-06||Maha Shivaratri|Hindu|Global|tradition|respect|hindu|Acknowledge the occasion and confirm any suitable fasting options.
2027-03-06||Wales vs England|Rugby|Cardiff|scheduled|footfall|rugby|Consider matchday menus, stock and staffing.
2027-03-06|2027-03-07|Laylat al-Qadr observance|Muslim|Global|provisional|respect|faith|Recognise this sacred period respectfully.
2027-03-07||Mothering Sunday|British|UK|fixed|celebrate|uk|Consider family dining or thoughtful gift ideas.
2027-03-08||International Women's Day|Global|Global|fixed|respect|faith|Recognise women in the team and community.
2027-03-09|2027-03-10|Eid al-Fitr|Muslim|Global|provisional|food|islam|Prepare suitable celebration meals, gifts or Eid greetings.
2027-03-13||Six Nations Super Saturday|Rugby|Wales|scheduled|footfall|rugbyAway|Consider group dining and takeaway options.
2027-03-17||St Patrick's Day|Irish|UK|fixed|celebrate|uk|Celebrate with Irish-inspired food or greetings.
2027-03-20|2027-03-21|Nowruz|Persian / Kurdish / Central Asian|Global|tradition|celebrate|faith|Celebrate spring and renewal with seasonal produce.
2027-03-21||Holika Dahan|Hindu|Global|tradition|respect|hindu|Acknowledge the festival's message of renewal.
2027-03-21||Palm Sunday|Christian|Global|fixed|respect|uk|Share a respectful greeting.
2027-03-21||Naw-Ruz|Baháʼí|Global|tradition|celebrate|faith|Recognise the Baháʼí New Year.
2027-03-22||Holi / Dol Jatra|Hindu / Bengali|Global|tradition|food|hindu|Consider colourful drinks, suitable vegetarian dishes or festive greetings.
2027-03-22|2027-03-23|Purim|Jewish|Global|fixed|celebrate|jewish|Share greetings or suitable verified sweet treats.
2027-03-23||Hola Mohalla|Sikh|Global|tradition|respect|faith|Recognise Sikh heritage and community spirit.
2027-03-23||Pakistan Day|Pakistani|Global|fixed|respect|pak|Acknowledge Pakistani heritage.
2027-03-25||Maundy Thursday|Christian|Global|fixed|respect|uk|Acknowledge the occasion without commercialising it.
2027-03-26||Good Friday|Christian|Global|fixed|respect|bank|Recognise the day and existing suitable meat-free choices.
2027-03-26||Independence Day|Bangladeshi|Global|fixed|respect|bd|Celebrate Bangladeshi heritage respectfully.
2027-03-28||Easter Sunday|Christian / British|Global|fixed|celebrate|uk|Consider family meals or Easter treats.
2027-03-29||Easter Monday|British|UK|fixed|celebrate|bank|Consider family-friendly bank holiday offerings.
2027-04-07||Ugadi|Telugu / Kannada|Global|tradition|food|india|Share regional New Year greetings and suitable foods.
2027-04-07||Gudi Padwa|Marathi / Hindu|Global|tradition|food|india|Celebrate the New Year with suitable festive foods.
2027-04-07|2027-04-15|Chaitra Navratri|Hindu|Global|tradition|food|hindu2|Highlight verified suitable vegetarian or fasting options.
2027-04-09||Gangaur|Rajasthani|Global|tradition|food|india|Recognise the tradition with suitable festive sweets.
2027-04-10||Women's Six Nations: Wales vs England|Rugby|Cardiff|scheduled|footfall|rugby|Welcome supporters with convenient matchday options.
2027-04-13||Chaitra Sankranti|Bengali|Global|tradition|food|bd|Celebrate the year-end with traditional treats.
2027-04-14||Pohela Boishakh|Bangladeshi|Global|fixed|food|bd|Celebrate Bengali New Year with greetings and suitable meals.
2027-04-14||Vaisakhi|Sikh / Punjabi|Global|tradition|celebrate|faith|Celebrate Punjabi heritage and community.
2027-04-14||Puthandu|Tamil|Global|tradition|food|india|Share Tamil New Year greetings and festive food ideas.
2027-04-14|2027-04-15|Vishu|Malayali|Global|tradition|food|india|Highlight Kerala-inspired ingredients where available.
2027-04-14|2027-04-15|Ram Navami|Hindu|Global|tradition|respect|hindu|Share respectful greetings and suitable existing vegetarian choices.
2027-04-15||Poila Boishakh|West Bengal|Global|tradition|food|india|Celebrate Bengali New Year with suitable sweets or dishes.
2027-04-19||Mahavir Jayanti|Jain|Global|tradition|respect|india|Acknowledge the occasion and verify any Jain-friendly claims.
2027-04-20||Hanuman Jayanti|Hindu|Global|tradition|respect|india|Acknowledge devotees celebrating the occasion.
2027-04-21|2027-04-29|Passover / Pesach|Jewish|Global|fixed|respect|jewish|Recognise the festival and only highlight verified suitable products.
2027-04-21|2027-05-02|Ridván|Baháʼí|Global|tradition|celebrate|faith|Share an inclusive greeting.
2027-04-23||St George's Day|English|UK|fixed|celebrate|uk|Celebrate English heritage with traditional favourites.
2027-04-24||Women's Six Nations: Wales vs Ireland|Rugby|Cardiff|scheduled|footfall|rugby|Plan for potential visitors near Cardiff Arms Park.
2027-04-30||Orthodox Good Friday|Orthodox Christian|Global|fixed|respect|orthodox|Respect the solemn occasion.
2027-05-02||Orthodox Easter|Orthodox Christian|Global|fixed|celebrate|orthodox|Share Easter greetings and suitable family meals.
2027-05-03||Early May Bank Holiday|British|UK|fixed|celebrate|bank|Consider bank holiday specials.
2027-05-04||Yom HaShoah|Jewish remembrance|Global|fixed|respect|jewish|Remembrance only; no commercial promotion.
2027-05-08||Akshaya Tritiya|Hindu / Jain|Global|tradition|celebrate|hindu|Share greetings celebrating prosperity and new beginnings.
2027-05-14||Sita Navami|Hindu|Global|tradition|respect|india|Acknowledge the occasion thoughtfully.
2027-05-15||Day of Arafah|Muslim|Global|provisional|respect|islamOther|Recognise this sacred day without promotional messaging.
2027-05-16|2027-05-17|Eid al-Adha|Muslim|Global|provisional|food|faith|Prepare suitable family meals and Eid greetings.
2027-05-18||Narasimha Jayanti|Hindu|Global|tradition|respect|india|Acknowledge devotees celebrating the occasion.
2027-05-20||Vesak / Buddha Purnima|Buddhist / Hindu|Global|tradition|respect|india|Recognise peace, compassion and community.
2027-05-24|2027-05-25|Lag BaOmer|Jewish|Global|fixed|celebrate|jewish|Consider suitable outdoor gathering products.
2027-05-25||Independence Day|Jordanian|Global|fixed|respect|jordan|Acknowledge Jordanian heritage.
2027-05-27|2027-06-06|Hay Festival|Literature and arts|Hay-on-Wye|scheduled|footfall|hay|Consider literary-themed ideas for nearby visitors.
2027-05-29|2027-06-04|Urdd Eisteddfod|Welsh youth culture|Newport|scheduled|footfall|urdd|Welcome families and celebrate Welsh youth culture.
2027-05-31||Spring Bank Holiday|British|UK|fixed|celebrate|bank|Consider family visits and seasonal products.
2027-06-04||Vat Savitri|Hindu|Global|tradition|respect|india|Share respectful greetings.
2027-06-06||Islamic New Year|Muslim|Global|provisional|respect|islamOther|Acknowledge the new Islamic year with a reflective message.
2027-06-09||Dragon Boat Festival|Chinese|Global|fixed|food|lunar|Share festive greetings or suitable traditional foods.
2027-06-10|2027-06-12|Shavuot|Jewish|Global|fixed|food|jewish|Highlight only verified suitable dairy products.
2027-06-12|2027-06-13|Pride Cymru|Community festival|Cardiff|scheduled|celebrate|pride|Welcome visitors and celebrate community inclusion.
2027-06-13||Ganga Dussehra|Hindu|Global|tradition|respect|india|Recognise its spiritual significance.
2027-06-14||Nirjala Ekadashi|Hindu|Global|tradition|respect|hindu|Awareness only; acknowledge the sacred fast.
2027-06-15||Ashura|Muslim|Global|provisional|respect|islamOther|Respectful remembrance only; no sales-led campaign.
2027-06-16||Guru Arjan Dev Martyrdom Day|Sikh|Global|tradition|respect|faith|Recognise remembrance or community service.
2027-06-18||Vat Purnima|Hindu|Global|tradition|respect|india|Respectfully acknowledge the tradition.
2027-06-20||Father's Day|British|UK|fixed|celebrate|uk|Consider family dining or gifting ideas.
2027-06-21||International Yoga Day|Global / Indian heritage|Global|fixed|respect|faith|Recognise wellness and community activities.
2027-06-21||Summer Solstice|British / Pagan traditions|UK|fixed|celebrate|uk|Consider seasonal products or summer menus.`;
export const calendar:CalendarEvent[]=rows.split('\n').map(row=>{const [date,end,title,community,scope,status,approach,source,idea]=row.split('|');return {id:'community-'+date+'-'+title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),date,end:end||date,title,community,scope,status:status as CalendarEvent['status'],approach:approach as CalendarEvent['approach'],source:sources[source as keyof typeof sources],idea};});
const towns=['cardiff','caerdydd','penarth','barry','pontyclun','bridgend','newport','casnewydd','caerphilly','swansea','abertawe','hay-on-wye','wales','cymru','wrexham','bangor','llanelli','aberystwyth','merthyr tydfil','port talbot','neath'];
function hasWord(location:string,name:string){return new RegExp('(?:^|[^a-z])'+name.replace(/[-]/g,'\\-')+'(?:$|[^a-z])','i').test(location);}
export function eventsFor(location:string,today:string,items=calendar){const loc=location.toLowerCase();const welsh=towns.some(t=>hasWord(loc,t))||/\b(?:cf|sa|ll|np|ld)\d{1,2}\s*\d[a-z]{2}\b/i.test(loc);return items.filter(e=>e.end>=today&&e.scope.split(';').some(s=>s==='Global'||s==='UK'||(s==='Wales'?welsh:hasWord(loc,s)||(s==='Cardiff'&&hasWord(loc,'caerdydd'))||(s==='Newport'&&hasWord(loc,'casnewydd'))))).sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title));}
export const dateLabel=(e:CalendarEvent)=>{const f=(d:string)=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'Europe/London'});return e.date===e.end?f(e.date):f(e.date)+' – '+f(e.end);};
export const statusLabel=(e:CalendarEvent)=>e.status==='provisional'?'Provisional · confirm locally':e.status==='tradition'?'Date varies · confirm locally':e.status==='scheduled'?'Scheduled · check organiser':'Calendar date';
export function eventBrief(e:CalendarEvent,b:Pick<Business,'sector'|'location'>){return `For this ${b.sector} in ${b.location||'the UK'}, suggest a short, culturally appropriate idea for ${e.title} (${e.community}, ${dateLabel(e)}; ${statusLabel(e)}). ${e.idea} ${e.approach==='respect'?'Respectful acknowledgement only, no offer or sales campaign.':'Use existing confirmed products or services only; ask if unknown.'} Never assume dietary certification, stock, prices or demand. Source: ${e.source}`;}
