import test from 'node:test'
import assert from 'node:assert/strict'
import {ensureTask3, taskAction, conflicts, taskView} from '../task3.js'
import {settleClaims} from '../participation.js'
import {changeEvent,date} from '../rules.js'
const admin={_id:'admin',name:'Admin',role:'Admin'}
const organizer={_id:'org',name:'Owner',role:'Organizer'}
const participants=['a','b','c'].map(id=>({_id:id,name:id,role:'Participant'}))
const workshop=(code,fee=1010)=>({code,title:code,owner:'org',published:true,format:'Workshop',capacity:2,fee,opening:'2027-01-13T10:00',closing:'2027-01-18T10:00'})
const entry=(id,code,confirmed,captain,status='Confirmed')=>({id,code,confirmed,captain,members:[captain],status})
const fixture=()=>({first:'2027-01-22',clock:'2027-01-15T22:00',events:[workshop('A'),workshop('B',10),workshop('C',0)],entries:[],notices:[]})
const perform=(f,u,action,body)=>taskAction(f,u,{action,...body},[],()=>{})
test('Date validation rejects malformed values before coercion and preserves valid minute precision',()=>{
 const invalid=[undefined,null,0,[],{}, {toString:null}, '2027-02-29', '2027-02-29T10:00', '2027-01-01T24:00', '2027-01-01T10:00:00']
 for(const value of invalid)for(const dateOnly of [true,false])
  assert.throws(()=>date(value,'festival time',dateOnly),e=>e.expected===true&&e.status===400&&e.message==='Enter a valid festival time.')
 assert.equal(date('2028-02-29','festival date',true),'2028-02-29')
 assert.equal(date('2027-01-22T10:00','festival time'),'2027-01-22T10:00')
})
test('Legacy invoices use original confirmation, exact midpoint and half-up rounding, including withdrawn history',()=>{
 const f=fixture()
 f.entries=[entry(1,'A','2027-01-13T10:00','a'),entry(2,'A','2027-01-15T22:00','b'),entry(3,'B','2027-01-13T11:00','a','Withdrawn'),entry(4,'C','2027-01-13T11:00','c')]
 ensureTask3(f);ensureTask3(f)
 assert.equal(f.task3.invoices.length,4)
 assert.deepEqual(f.task3.invoices.map(i=>i.charge),[859,1010,9,0])
 assert.equal(f.task3.invoices[2].voided,true)
 assert.equal(taskView(f,participants[2],[],[]).data.invoices[0].settled,true)
})
test('Versioned allocations reject conflicts without replacing sessions; back-to-back is valid',()=>{
 const f=fixture()
 f.entries=[entry(1,'A','2027-01-13T10:00','a'),entry(2,'B','2027-01-13T11:00','a')]
 for(const code of ['V1','V2'])perform(f,admin,'createVenue',{code,name:code,seats:5})
 const base={code:'A',venue:'V1',day:f.first,start:'09:00',end:'10:00',version:0}
 perform(f,organizer,'allocate',base)
 assert.throws(()=>perform(f,organizer,'allocate',{...base,code:'B',venue:'V2'}),/Conflicting commitments/)
 perform(f,organizer,'allocate',{...base,code:'B',start:'10:00',end:'11:00'})
 assert.throws(()=>perform(f,organizer,'allocate',{...base,start:'11:00',end:'12:00'}),/obsolete/)
 assert.deepEqual(conflicts(f,'B',['a']),[])
 assert.equal(f.task3.allocations[0].version,1)
})
test('Identical payment decision retries do not duplicate the record; transaction reuse is rejected',()=>{
 const f=fixture()
 f.entries=[entry(1,'A','2027-01-13T10:00','a')]
 perform(f,participants[0],'submitPayment',{entry:1,reference:' TX-A ',amount:859,transactionId:'submit-1'})
 const decision={entry:1,reference:'tx-a',transactionId:'decision-1'}
 perform(f,admin,'verifyPayment',decision)
 const snapshot=JSON.stringify(f)
 assert.equal(perform(f,admin,'verifyPayment',decision),false)
 assert.equal(JSON.stringify(f),snapshot)
 assert.throws(()=>perform(f,admin,'rejectPayment',{...decision,reason:'Different'}),/different operation/)
})
test('Ranking uses unrounded execution tie-break, submitted order, and excludes insufficient attendance',()=>{
 const f=fixture()
 const e={...workshop('COMP',0),format:'Competition',capacity:4}
 f.events.push(e)
 const judges=['j1','j2','j3'].map(id=>({_id:id,role:'Judge',name:id}))
 const team=(id,n,attended)=>({id,code:'COMP',name:'Team '+id,confirmed:'2027-01-13T10:00',captain:'m'+id+'-0',members:Array.from({length:n},(_,i)=>'m'+id+'-'+i),status:'Confirmed',attended})
 f.entries=[team(1,4,3),team(2,4,3),team(3,4,3),team(4,5,3)]
 ensureTask3(f)
 f.task3.allocations.push({code:'COMP',venue:'V',day:f.first,start:'09:00',end:'10:00',judges:judges.map(j=>j._id),version:1})
 f.task3.attendance.push({code:'COMP',opened:f.clock,final:f.clock,roster:f.entries.flatMap(x=>x.members.map((member,i)=>({entry:x.id,member,decision:i<x.attended?'Present':'Absent'})))})
 for(const j of judges)for(const x of f.entries.slice(0,3)){
  const scores=x.id===1?{Design:80,Execution:80,Impact:80}:{Design:76,Execution:89,Impact:80}
  perform(f,j,'submitEvaluation',{code:'COMP',entry:x.id,scores})
 }
 perform(f,organizer,'publishResults',{code:'COMP'})
 const rows=f.task3.rankings[0].versions[0].rows
 assert.deepEqual(rows.map(r=>r.entry),[2,3,1])
 assert.deepEqual(rows.map(r=>r.score),['80.00','80.00','80.00'])
 assert.deepEqual(rows.map(r=>r.rank),[1,2,3])
 const captain={_id:f.entries[0].captain,role:'Participant',name:'Captain'}
 perform(f,captain,'appeal',{code:'COMP',entry:1,criterion:'Design',grounds:'Review'})
 perform(f,admin,'acceptAppeal',{code:'COMP',appeal:1,version:1,reason:'Private ruling',score:100})
 const notices=f.notices.filter(n=>n.action.startsWith('Appeal accepted'))
 assert.equal(notices.length,12)
 for(const x of f.entries.slice(0,3))for(const m of x.members){
  const note=notices.find(n=>n.to===m)
  assert.equal(note.entry,x.id)
  assert.equal(note.name,x.name)
  assert.equal(note.action.includes('Private ruling'),x.id===1)
 }
 f.clock=f.task3.rankings[0].closes
 assert.throws(()=>perform(f,captain,'appeal',{code:'COMP',entry:1,criterion:'Design',grounds:'Late'}),/window is closed/)
})
test('P02 code order precedes closing time when settling newly eligible waiting claims',()=>{
 const f=fixture()
 f.events=[{...workshop('A2'),closing:'2027-01-17T10:00'},workshop('A10')]
 for(let i=0;i<3;i++){
  f.events.push(workshop('F'+i,0))
  f.entries.push(entry(i+1,'F'+i,'2027-01-13T10:00','a'))
 }
 for(const [id,code] of [[4,'A2'],[5,'A10']])f.entries.push({...entry(id,code,null,'a','Waiting'),division:'A',submitted:'2027-01-13T10:00'})
 settleClaims(f)
 assert.equal(f.entries[3].status,'Waiting')
 assert.equal(f.entries[4].status,'Confirmed')
 assert.equal(f.task3.invoices.find(i=>i.entry===5).charge,1010)
})
test('Cancellation voids outstanding invoices, grants full refunds, records entry-specific notices and expires invitations once',()=>{
 const f=fixture()
 f.entries=[entry(1,'A','2027-01-13T10:00','a'),entry(2,'A','2027-01-13T11:00','b'),{...entry(3,'A',null,'c','Waiting'),division:'C'}]
 f.invites=[{id:1,code:'A',name:'Team',from:'a',to:'c',status:'Pending'}]
 perform(f,participants[0],'submitPayment',{entry:1,reference:'Paid',amount:859})
 perform(f,admin,'verifyPayment',{entry:1,reference:'Paid'})
 perform(f,participants[1],'submitPayment',{entry:2,reference:'Pending',amount:859})
 perform(f,admin,'cancelEvent',{code:'A',transactionId:'cancel'})
 const snapshot=JSON.stringify(f)
 assert.equal(perform(f,admin,'cancelEvent',{code:'A',transactionId:'cancel'}),false)
 assert.equal(JSON.stringify(f),snapshot)
 assert.ok(f.entries.every(e=>e.status==='Withdrawn'))
 assert.equal(f.task3.invoices[0].entitlement,859)
 assert.equal(f.task3.invoices[1].payments[0].status,'Voided')
 assert.equal(f.invites[0].status,'Expired')
 assert.deepEqual(f.notices.filter(n=>n.action.startsWith('Event canceled')).map(n=>n.entry),[1,2,3])
 assert.equal(f.notices.filter(n=>n.action.startsWith('Invitation expired')).length,2)
})
test('Unpublished allocated competitions remain private while reservations survive republication',()=>{
 const f=fixture()
 f.clock='2027-01-01T09:00'
 const judges=['j1','j2','j3'].map(id=>({_id:id,role:'Judge'}))
 const other={_id:'other',role:'Organizer'}
 f.events=[{...workshop('PRIVATE',0),format:'Competition'}, {...workshop('PUBLIC',0),owner:'other'}]
 perform(f,admin,'createVenue',{code:'V',name:'Hall',seats:20})
 const base={venue:'V',day:f.first,start:'09:00',end:'10:00',version:0}
 taskAction(f,organizer,{action:'allocate',code:'PRIVATE',...base,judges:judges.map(j=>j._id)},judges,()=>{})
 changeEvent(f,'org','PRIVATE','unpublish',{})
 assert.deepEqual(taskView(f,judges[0],[],judges).data.assigned,[])
 assert.throws(()=>taskAction(f,other,{action:'allocate',code:'PUBLIC',...base,judges:[]},judges,()=>{}),e=>e.status===409 && /Reserved session/.test(e.message) && !e.message.includes('PRIVATE'))
 changeEvent(f,'org','PRIVATE','publish',{})
 assert.deepEqual(taskView(f,judges[0],[],judges).data.assigned.map(s=>s.code),['PRIVATE'])
 assert.equal(f.task3.allocations[0].version,1)
})
test('Submitting the same completed evaluation clears an unfinished draft without duplicating history',()=>{
 const f=fixture(), judge={_id:'j1',role:'Judge'}
 f.events=[{...workshop('COMP',0),format:'Competition'}]
 f.entries=[{...entry(1,'COMP','2027-01-13T10:00','a'),members:['a','b','c']}]
 ensureTask3(f)
 f.task3.allocations.push({code:'COMP',venue:'V',day:f.first,start:'09:00',end:'10:00',judges:['j1','j2','j3'],version:1})
 f.task3.attendance.push({code:'COMP',opened:f.clock,final:f.clock,roster:f.entries[0].members.map(member=>({entry:1,member,decision:'Present'}))})
 const complete={code:'COMP',entry:1,scores:{Design:80,Execution:80,Impact:80}}
 perform(f,judge,'submitEvaluation',complete)
 perform(f,judge,'saveDraft',{...complete,scores:{Design:99}})
 perform(f,judge,'submitEvaluation',complete)
 assert.equal(f.task3.evaluations[0].draft,null)
 assert.equal(f.task3.evaluations[0].submissions.length,1)
})
