const assert = require('node:assert/strict');
const {makeDraft, parseSelection, enhance} = require('../docs/b/enquiry.js');

const serviceKeys = ['private-chef','catering'];
const courseKeys = ['regular','premium','luxury'];
for (const lang of ['ja','en-GB','zh-Hans']) {
  const blank = makeDraft({},lang);
  assert.equal(blank.recipient,'livekitchen.co@gmail.com');
  assert.ok(blank.body.includes(': '));
  for (const service of serviceKeys) for (const course of courseKeys) {
    const selection = parseSelection('?service='+service+'&course='+course+'&date=SHOULD_NOT_PREFILL');
    assert.deepEqual(selection,{service,course});
    const raw = {...selection, date:'2027-01-10 18:00', place:'東京', guests:'4 + 2', budget:'¥80,000', details:'A&B? #寿司 🍣\nNext line'};
    const draft = makeDraft(raw,lang);
    const mail = new URL(draft.mailto);
    assert.equal(mail.protocol,'mailto:');
    assert.equal(mail.pathname,'livekitchen.co@gmail.com');
    assert.equal(mail.searchParams.get('subject'),draft.subject);
    assert.equal(mail.searchParams.get('body').replaceAll('\r\n','\n'),draft.body);
    assert.ok(draft.body.includes('A&B? #寿司 🍣'));
    assert.ok(draft.body.includes('4 + 2'));
    assert.ok(!draft.subject.includes('東京'));
    assert.ok(draft.subject.includes(course[0].toUpperCase()+course.slice(1)));
  }
}
assert.deepEqual(parseSelection('?service=external&course=bad&details=alice'),{service:'',course:''});
assert.doesNotThrow(()=>makeDraft({details:'\ud800'},'ja'));
assert.ok(!makeDraft({details:'A'.repeat(550)}).body.includes('A'.repeat(501)));

// DOM fixture: verifies initial selection, live preview, action handlers,
// clipboard denied path and use of the fixed event schema (no visitor data).
function fixture(lang, search, denyClipboard=false) {
  function control(extra={}) {
    return {value:'',textContent:'',handlers:{},hidden:false,
      addEventListener(name,handler){this.handlers[name]=handler;},
      focus(){this.focused=true;},select(){this.selected=true;},...extra};
  }
  const fields=['service','course','date','place','guests','budget','details'].map(key=>control({dataset:{enquiryField:key}}));
  const output = control(), subject = control(), status = control(), open = control(), copy = control();
  const items={'[data-enquiry-preview]':output,'[data-enquiry-subject]':subject,'[data-enquiry-status]':status,'[data-enquiry-open]':open,'[data-enquiry-copy]':copy};
  const panel=control({hidden:true,querySelectorAll:()=>fields,querySelector:key=>items[key]});
  const doc={documentElement:{lang},querySelector:()=>panel};
  const clipboard=[],events=[];
  const win={location:{search,href:'https://preview.livekitchen.tokyo/'},
    navigator:{clipboard:{writeText:async value=>{if(denyClipboard) throw Error('denied'); clipboard.push(value);}}},
    lkTrack:(event,params)=>events.push([event,params])};
  enhance(doc,win);
  return {fields,output,subject,status,open,copy,panel,win,clipboard,events};
}
(async()=>{
 for(const lang of ['ja','en-GB','zh-Hans']){
  for(const deny of [false,true]){
   const f=fixture(lang,'?service=catering&course=premium&details=SHOULD_NOT_PREFILL',deny);
   assert.equal(f.panel.hidden,false);
   assert.equal(f.fields[0].value,'catering');
   assert.equal(f.fields[1].value,'premium');
   assert.equal(f.fields[6].value,'');
   f.fields[6].value='Visitor private content & test';
   f.fields[6].handlers.input();
   assert.ok(f.output.value.includes('Visitor private content & test'));
   const message=f.output.value;
   await f.copy.handlers.click();
   if(deny){
    assert.ok(f.output.focused && f.output.selected);
    assert.equal(f.clipboard.length,0);
    assert.equal(f.events.length,0);
   } else {
    assert.deepEqual(f.clipboard,[message]);
    assert.deepEqual(f.events,[['enquiry_copy',{placement:'contact'}]]);
   }
   f.open.handlers.click();
   const mail=new URL(f.win.location.href);
   assert.equal(mail.pathname,'livekitchen.co@gmail.com');
   assert.equal(mail.searchParams.get('body').replaceAll('\r\n','\n'),message);
   assert.deepEqual(f.events.at(-1),['email_click',{placement:'contact'}]);
   assert.ok(!JSON.stringify(f.events).includes('Visitor private content'));
  }
 }
 console.log('Enquiry draft: 3 locales × 6 service/course combinations, empty form, URI roundtrip, live preview, clipboard granted/denied and safe event parameters: passed.');
})().catch(err=>{console.error(err);process.exitCode=1});
