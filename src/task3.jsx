import React, {useRef,useState} from 'react'
import {CalendarDays, MapPin, Clock3, ArrowRight, Ticket, ClipboardCheck, Landmark, Gavel, Trophy, FileText, Wallet, ShieldCheck} from 'lucide-react'
import './task3.css'

const criteria = ['Design','Execution','Impact']
const money = n => 'PKR ' + (n ?? 0).toLocaleString('en-US')
const tm = value => value ? value.replace('T',' · ') + ' PKT' : '—'
const names = { '/program':'Festival Program','/results':'Competition Results','/my-schedule':'My Schedule','/statements':'My Statements','/venues':'Venues','/finance':'Financial Reports','/appeals':'Appeals','/audit':'Audit History','/cancellations':'Event Cancellation','/event-operations':'Event Operations','/judging':'Judging' }
export const taskRoutes = { '/program':'Public','/results':'Public','/my-schedule':'Participant','/statements':'Participant','/venues':'Admin','/finance':'Admin','/appeals':'Admin','/audit':'Admin','/cancellations':'Admin','/event-operations':'Organizer','/judging':'Judge' }
export function taskRoute(path) {
  if (path.startsWith('/event-operations/')) return '/event-operations'
  if (path.startsWith('/judging/')) return '/judging'
  return Object.hasOwn(taskRoutes,path) ? path : null
}
export function TaskLinks({role}) {
  const paths = role === 'Participant' ? ['/my-schedule','/statements'] : role === 'Admin' ? ['/venues','/finance','/appeals','/audit','/cancellations'] : role === 'Organizer' ? ['/event-operations'] : []
  return paths.length ? <div className="task-links">{paths.map(p=><a href={p} key={p} className="outline">{names[p]} <ArrowRight size={15}/></a>)}</div> : null
}
function Empty({children='No records yet.'}) {return <div className="empty">{children}</div>}
function Field({label,children,...props}) {return <label className="task-field"><span>{label}</span>{children || <input required {...props}/>}</label>}
function Select({label,options,value,onChange,defaultValue,required=true,disabled=false,name}) {return <Field label={label}><select aria-label={label} name={name} required={required} disabled={disabled} {...(value!==undefined?{value,onChange}:{defaultValue:defaultValue??''})}>{options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></Field>}
function Command({api,reload,label,make,children,reset=false,disabled=false,extra=null}) {
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(false)
  const retry=useRef(null)
  async function send(e){
    e.preventDefault();const form=e.currentTarget;setBusy(true);setError('');setDone(false)
    try {
      const body=make(Object.fromEntries(new FormData(form)),e.nativeEvent.submitter?.value)
      const json=JSON.stringify(body)
      if (!retry.current || retry.current.json!==json) retry.current={json,id:body.transactionId || crypto.randomUUID()}
      await api('task3',{...body,transactionId:retry.current.id})
      await reload()
      retry.current=null
      if(reset) form.reset()
      setDone(true)
    }catch(err){setError(err.message)}finally{setBusy(false)}
  }
  return <form className="task-command" onSubmit={send} onInput={()=>{setError('');setDone(false)}}>
    {children}
    {error&&<p className="notice error" role="alert">{error}</p>}
    {done&&<p className="notice" role="status">Saved successfully.</p>}
    <div className="buttons"><button className="btn small" disabled={busy||disabled} value="submit">{busy?'Saving…':label}</button>{extra&&<button className="outline" disabled={busy||disabled} value="draft">{extra}</button>}</div>
  </form>
}
function Metrics({items}){return <div className="task-metrics">{items.map(([key,val])=><div key={key}><span>{key}</span><strong>{val}</strong></div>)}</div>}
const venueName=(data,code)=>data.task3.venues.find(v=>v.code===code)?.name||code
function Session({data,e}){
  const s=e?.session
  return e?.cancelled?<span className="task-state canceled">Canceled</span>:s?<div className="task-session"><span><CalendarDays size={16}/>{s.day}</span><span><Clock3 size={16}/>{s.start}–{s.end} PKT</span><span><MapPin size={16}/>{venueName(data,s.venue)} ({s.venue})</span></div>:<span className="task-state">Unscheduled</span>
}
export function EventProgramInfo({data,e}){
  return <section className="panel task-event-info"><div className="row"><h2>Festival session</h2>{e.cancelled?<strong className="task-state canceled">Canceled</strong>:<strong>{e.free} places remaining · {e.waiting} waiting</strong>}</div>
    <Session data={data} e={e}/>
    {e.cancelled&&<p>{e.cancelled.reason} · {tm(e.cancelled.at)}</p>}
    {e.own&&e.published&&!e.cancelled&&<a className="link" href={'/event-operations/'+e.code}>Schedule and event operations <ArrowRight size={15}/></a>}
  </section>
}
function EventRow({data,e,caption}) {
  return <article className="task-event"><div><a className="link" href={'/events/'+e.code}>{e.code} · {e.title}</a><p>{e.format} · {e.state}{caption?' · '+caption:''}</p><Session data={data} e={e}/></div><div className="task-event-space">{e.cancelled?'Canceled':e.free+' places left'}{!e.cancelled&&<small>{e.waiting} waiting</small>}</div></article>
}
function dayOptions(first){
  if(!first)return []
  return Array.from({length:3},(_,i)=>new Date(Date.parse(first+'T00:00Z')+i*86400000).toISOString().slice(0,10))
}
function Program({data}) {
  const query=new URLSearchParams(location.search),[day,setDay]=useState(query.get('day')||''),[venue,setVenue]=useState(query.get('venue')||'')
  const published=data.events.filter(e=>e.published), days=dayOptions(data.first)
  function filter(k,v){const next={day,venue,[k]:v};const params=new URLSearchParams(Object.entries(next).filter(([,v])=>v));history.replaceState(null,'','/program'+(params.size?'?'+params:''));k==='day'?setDay(v):setVenue(v)}
  const filtered=published.filter(e=>!e.cancelled&&(!day|| (day==='unscheduled'?!e.session:e.session?.day===day))&&(!venue||e.session?.venue===venue))
  const scheduled=filtered.filter(e=>e.session).sort((a,b)=>(a.session.day+a.session.start+a.code).localeCompare(b.session.day+b.session.start+b.code))
  const unscheduled=filtered.filter(e=>!e.session)
  const canceled=day||venue?[]:published.filter(e=>e.cancelled)
  return <><div className="panel task-filters"><Select label="Festival day" value={day} onChange={e=>filter('day',e.target.value)} options={[[ '', 'All days'],...days.map(x=>[x,x]),['unscheduled','Unscheduled']]}/><Select label="Venue" value={venue} onChange={e=>filter('venue',e.target.value)} options={[[ '', 'All venues'],...data.task3.venues.map(v=>[v.code,v.name])]}/></div>
    {!filtered.length&&!canceled.length&&<Empty>No events match these filters.</Empty>}
    {days.map(d=>{const list=scheduled.filter(e=>e.session.day===d);return list.length?<section className="panel task-list" key={d}><h2>{d}</h2>{list.map(e=><EventRow key={e.code} data={data} e={e}/>)}</section>:null})}
    {!!unscheduled.length&&<section className="panel task-list"><h2>Unscheduled events</h2>{unscheduled.map(e=><EventRow key={e.code} data={data} e={e}/>)}</section>}
    {!!canceled.length&&<section className="panel task-list"><h2>Canceled events</h2>{canceled.map(e=><EventRow key={e.code} data={data} e={e}/>)}</section>}</>
}
function MySchedule({data}) {
  const events=new Map(data.events.map(e=>[e.code,e]))
  const current=(data.entries||[]).filter(x=>['Confirmed','Waiting'].includes(x.status)&&events.has(x.code))
  const groups=[
    ['Confirmed sessions',current.filter(x=>x.status==='Confirmed'&&events.get(x.code)?.session).sort((a,b)=>{const s=events.get(a.code).session,t=events.get(b.code).session;return (s.day+s.start+a.code).localeCompare(t.day+t.start+b.code)})],
    ['Unscheduled commitments',current.filter(x=>x.status==='Confirmed'&&!events.get(x.code)?.session)],
    ['Waiting entries',current.filter(x=>x.status==='Waiting')]
  ]
  return <>{groups.map(([label,xs])=><section className="panel task-list" key={label}><h2>{label}</h2>{xs.length?xs.map(x=><EventRow key={x.id} data={data} e={events.get(x.code)} caption={'Entry #'+x.id+(x.name?' · '+x.name:'')}/>):<Empty>No {label.toLowerCase()}.</Empty>}</section>)}</>
}
function Invoice({data,i,api,reload,admin=false}){
  const e=data.events.find(e=>e.code===i.code)
  const pending=i.payments.find(p=>p.status==='Pending')
  const canPay=!admin&&i.payer===data.me._id&&!i.voided&&i.balance>0&&!pending
  return <article className="panel task-list invoice">
    <div className="row"><div><a className="link" href={'/events/'+i.code}>{i.code} · {e?.title||i.code}</a><h3>Entry #{i.entry}</h3><p>Confirmed {tm(i.confirmed)}</p></div><strong className={'task-state '+(i.voided?'canceled':i.settled?'settled':'')}>{i.voided?'Voided':i.settled?'Settled':pending?'Payment pending':'Outstanding'}</strong></div>
    <Metrics items={[[ 'Original fee',money(i.originalFee)],['Discount ('+i.discountRate+'%)',money(i.discount)],['Charge',money(i.charge)],['Verified amount',money(i.verified)],['Outstanding balance',money(i.balance)],['Refund entitlement',money(i.entitlement)],['Refunds paid',money(i.refunded)],['Refund still due',money(i.refundDue)]]}/>
    {i.voidReason&&<p>Void reason: {i.voidReason}</p>}
    {!!i.payments.length&&<div className="task-history"><h3>Payment submissions</h3>{i.payments.map(p=><div className="task-history-row" key={p.reference}><div><strong>{p.reference}</strong><p>{money(p.amount)} · {tm(p.at)} · {p.status}</p>{p.reason&&<p>{p.reason}</p>}{p.resolved&&<p>Decision: {tm(p.resolved)}</p>}</div></div>)}</div>}
    {!!i.refunds.length&&<div className="task-history"><h3>Refund installments</h3>{i.refunds.map(r=><div className="task-history-row" key={r.transactionId}><strong>{r.transactionId}</strong><span>{money(r.amount)} · {tm(r.at)}</span></div>)}</div>}
    {canPay&&<Command api={api} reload={reload} label="Submit simulated payment" reset make={v=>({action:'submitPayment',entry:i.entry,reference:v.reference,amount:Number(v.amount)})}><Field label="Payment reference" name="reference"/><Field label="Amount (PKR)" name="amount" type="number" readOnly value={i.balance}/><small>Simulated payment only. No real payment is taken.</small></Command>}
    {admin&&pending&&<div className="task-two"><Command api={api} reload={reload} label="Verify payment" make={()=>({action:'verifyPayment',entry:i.entry,reference:pending.reference})}/><Command api={api} reload={reload} label="Reject payment" make={v=>({action:'rejectPayment',entry:i.entry,reference:pending.reference,reason:v.reason})}><Field name="reason" label="Rejection reason"/></Command></div>}
    {admin&&i.refundDue>0&&<Command api={api} reload={reload} label="Record refund installment" reset make={v=>({action:'refund',entry:i.entry,transactionId:v.transactionId,amount:Number(v.amount)})}><div className="task-two"><Field label="Transaction ID" name="transactionId"/><Field label="Refund amount (PKR)" name="amount" type="number" min="1" max={i.refundDue}/></div></Command>}
  </article>
}
function Statements(props){return <>{props.data.task3.invoices.length?props.data.task3.invoices.map(i=><Invoice {...props} i={i} key={i.entry}/>):<Empty>No confirmation invoices yet.</Empty>}</>}
function VenueForm({v,api,reload}) {
  return <Command api={api} reload={reload} label={v?'Save venue':'Create venue'} reset={!v} make={x=>({action:v?'editVenue':'createVenue',code:v?.code||x.code,name:x.name,seats:Number(x.seats)})}><div className="task-three"><Field label="Venue code" name="code" defaultValue={v?.code} disabled={!!v}/><Field label="Venue name" name="name" defaultValue={v?.name}/><Field label="Seats" name="seats" type="number" min="1" defaultValue={v?.seats}/></div></Command>
}
function Venues(props){return <><section className="panel task-list"><h2>Create venue</h2><VenueForm {...props}/></section>{props.data.task3.venues.map(v=><section className="panel task-list" key={v.code}><div className="row"><h2>{v.code} · {v.name}</h2><strong>{v.seats} seats</strong></div><details><summary>Edit venue</summary><VenueForm {...props} v={v}/></details></section>)}</>}
function Allocator({data,e,ops,api,reload}){
  const s=e.session, locked=!!ops.attendance, judges=data.task3.judges
  return <section className="panel task-list"><div className="row"><h2>Session allocation</h2><span>{s?'Version '+s.version:'Unscheduled'}</span></div><Session data={data} e={e}/>
    <Command key={e.code+'-'+(s?.version||0)+'-'+locked+'-'+ops.judgeFixed} api={api} reload={reload} label={s?'Save allocation':'Allocate session'} disabled={!data.task3.venues.length|| (e.format==='Competition'&&judges.length<3) || (locked&&ops.judgeFixed)} make={v=>({action:'allocate',code:e.code,version:s?.version||0,venue:v.venue||s?.venue,day:v.day||s?.day,start:v.start||s?.start,end:v.end||s?.end,judges:e.format==='Competition'?ops.judgeFixed?s.judges:[v.judge1,v.judge2,v.judge3]:[]})}>
      <p>Required venue capacity: <strong>{e.capacity*(e.format==='Competition'?5:1)} seats</strong></p>
      <div className="task-two"><Select label="Venue" name="venue" disabled={locked} defaultValue={s?.venue} options={[[ '', 'Select venue'],...data.task3.venues.map(v=>[v.code,v.name+' · '+v.seats+' seats'])]}/><Select label="Festival day" name="day" disabled={locked} defaultValue={s?.day} options={[[ '', 'Select day'],...dayOptions(data.first).map(d=>[d,d])]}/></div>
      <div className="task-two"><Field label="Start time (PKT)" name="start" type="time" min="09:00" max="18:00" step="1800" defaultValue={s?.start} disabled={locked}/><Field label="End time (PKT)" name="end" type="time" min="09:00" max="18:00" step="1800" defaultValue={s?.end} disabled={locked}/></div>
      {e.format==='Competition'&&<div className="task-three">{[0,1,2].map(n=><Select key={n} label={'Judge '+(n+1)} name={'judge'+(n+1)} disabled={ops.judgeFixed} defaultValue={s?.judges?.[n]} options={[[ '', 'Select judge'],...judges.map(j=>[j.id,j.name+' · '+j.email])]}/>)}</div>}
      {locked&&<small>Attendance is open: venue and session are fixed.{ops.judgeFixed?' Judges are fixed.':''}</small>}
      {!data.task3.venues.length&&<p className="notice error">An administrator must create a venue first.</p>}
      {e.format==='Competition'&&judges.length<3&&<p className="notice error">Three judge accounts are required.</p>}
    </Command>
  </section>
}
function Attendance({data,e,ops,api,reload}){
  const a=ops.attendance
  return <section className="panel task-list"><div className="row"><h2>Attendance</h2><strong className="task-state">{a?.final?'Final':a?'Open':'Not opened'}</strong></div>
    {!a?<><p>{e.session?'Open attendance after registration closes.':'Allocate a session first.'}</p>{e.session&&e.state==='Closed'&&<Command api={api} reload={reload} label="Open attendance" make={()=>({action:'openAttendance',code:e.code})}/>}</>:<>
      {a.roster.length?a.roster.map(r=><article className="task-event" key={r.entry+'-'+r.member}><div><strong>{data.people?.[r.member]||r.member}</strong><p>Entry #{r.entry} · {r.settled?'Settled':'Unsettled'} · {r.decision||'Not marked'}</p></div>{!a.final&&<Command key={r.entry+'-'+r.member+'-'+r.decision} api={api} reload={reload} label="Save attendance" make={v=>({action:'markAttendance',code:e.code,entry:r.entry,member:r.member,decision:v.decision})}><Select name="decision" label="Attendance decision" defaultValue={r.decision||''} options={[[ '', 'Choose decision'],...(r.settled?[['Present','Present']]:[]),['Absent','Absent']]}/></Command>}</article>):<Empty>No confirmed members.</Empty>}
      {!a.final&&<Command api={api} reload={reload} label="Finalize attendance" make={()=>({action:'finalizeAttendance',code:e.code})}/>}
    </>}
  </section>
}
function OrganizerOps({data,api,reload,path}){
  const owned=data.events.filter(e=>e.own&&e.published)
  const code=path.split('/')[2],e=owned.find(e=>e.code===code)
  if(!code)return <section className="panel task-list">{owned.length?owned.map(e=><div className="task-event" key={e.code}><div><a className="link" href={'/event-operations/'+e.code}>{e.code} · {e.title}</a><Session data={data} e={e}/></div><a className="outline" href={'/event-operations/'+e.code}>Manage <ArrowRight size={15}/></a></div>):<Empty>No owned published events.</Empty>}</section>
  if(!e)return <Empty>Event is unavailable or not owned by your account.</Empty>
  const ops=data.task3.owned.find(x=>x.code===code), published=data.task3.rankings.some(r=>r.code===code)
  return <><a className="link" href="/event-operations">← Owned events</a><div className="row"><h2>{e.code} · {e.title}</h2><a className="outline" href={'/events/'+e.code}>View entries</a></div>
    {e.cancelled?<Empty>Event canceled: {e.cancelled.reason}</Empty>:<><Allocator data={data} e={e} ops={ops} api={api} reload={reload}/><Attendance data={data} e={e} ops={ops} api={api} reload={reload}/>
    {e.format==='Competition'&&ops.attendance?.final&&<section className="panel task-list"><div className="row"><h2>Eligibility & evaluation progress</h2><strong>{published?'Published':'Not published'}</strong></div>{ops.eligible.length?ops.eligible.map(t=><div className="task-event" key={t.entry}><div><strong>{t.name} · Entry #{t.entry}</strong><p>{t.present} present · {t.required} required</p></div><span>{t.eligible?t.submitted+'/3 evaluations submitted':t.reason}</span></div>):<Empty>No confirmed teams.</Empty>}
    {!published&&<Command api={api} reload={reload} label="Publish results" disabled={!ops.eligible.some(t=>t.eligible)||ops.eligible.some(t=>t.eligible&&t.submitted!==3)} make={()=>({action:'publishResults',code:e.code})}/>}
    {published&&<a className="link" href={'/results?event='+e.code}>View published results →</a>}</section>}</>}
  </>
}
function JudgeForm({assigned,t,api,reload}){
  const v=assigned.evaluations.find(x=>x.entry===t.entry),sub=v?.submissions.at(-1),saved=v?.draft?.scores||sub?.scores||{}
  return <article className="panel task-list"><div className="row"><h2>{t.name} · Entry #{t.entry}</h2><strong>{sub?'Submitted v'+sub.version:'Not submitted'}</strong></div>
    {!assigned.published&&<Command key={JSON.stringify(saved)+'-'+(sub?.version||0)} api={api} reload={reload} label="Submit scores" extra="Save private draft" make={(v,chosen)=>({action:chosen==='draft'?'saveDraft':'submitEvaluation',code:assigned.code,entry:t.entry,scores:Object.fromEntries(criteria.filter(k=>v[k]!=='').map(k=>[k,Number(v[k])]))})}><div className="task-three">{criteria.map(k=><Field key={k} label={k+' (0–100)'}><input name={k} type="number" min="0" max="100" defaultValue={saved[k]??''}/></Field>)}</div></Command>}
    {!!v?.submissions.length&&<details><summary>My submitted versions</summary>{v.submissions.map(s=><div className="task-event" key={s.version}><strong>Version {s.version} · {tm(s.at)}</strong><span>{criteria.map(k=>k+' '+s.scores[k]).join(' · ')}</span></div>)}</details>}
  </article>
}
function Judging({data,api,reload,path}){
  const code=path.split('/')[2],assigned=data.task3.assigned
  if(!code)return <section className="panel task-list">{assigned.length?assigned.map(s=><div className="task-event" key={s.code}><div><a className="link" href={'/judging/'+s.code}>{s.code} · {data.events.find(e=>e.code===s.code)?.title}</a><Session data={data} e={{session:s}}/><p>{s.attendanceFinal?s.evaluations.filter(x=>x.submissions.length).length+' of '+s.eligible.length+' teams evaluated':'Attendance not final'}</p></div><a href={'/judging/'+s.code} className="outline">Evaluate</a></div>):<Empty>No competitions assigned.</Empty>}</section>
  const s=assigned.find(x=>x.code===code)
  if(!s)return <Empty>This competition is not assigned to you.</Empty>
  return <><a className="link" href="/judging">← Assigned competitions</a><section className="panel task-list"><h2>{s.code} · {data.events.find(e=>e.code===s.code)?.title}</h2><Session data={data} e={{session:s}}/><p>{s.published?'Results published; evaluations locked.':s.attendanceFinal?'Evaluate eligible teams.':'Wait for final attendance.'}</p></section>{s.attendanceFinal&&(s.eligible.length?s.eligible.map(t=><JudgeForm key={t.entry} assigned={s} t={t} api={api} reload={reload}/>):<Empty>No eligible teams.</Empty>)}</>
}
function Results({data,api,reload}){
  const selections=data.task3.rankings,query=new URLSearchParams(location.search),[code,setCode]=useState(query.get('event')||selections[0]?.code||''),[version,setVersion]=useState(Number(query.get('version'))||0)
  const r=selections.find(x=>x.code===code),v=r?.versions.find(x=>x.version===version)||r?.versions.at(-1),mine=data.me?.role==='Participant'
  const eligible=(data.task3.eligibility||[]).filter(x=>!x.eligible)
  function change(k,value){const next=k==='event'?{event:value,version:0}:{event:code,version:value};history.replaceState(null,'','/results?'+new URLSearchParams(next));if(k==='event'){setCode(value);setVersion(0)}else setVersion(Number(value))}
  return <><div className="panel task-filters"><Select label="Competition" value={code} onChange={e=>change('event',e.target.value)} options={[[ '', 'Select competition'],...selections.map(r=>[r.code,r.code+' · '+(data.events.find(e=>e.code===r.code)?.title||r.code)])]}/>{r&&<Select label="Publication version" value={String(v.version)} onChange={e=>change('version',e.target.value)} options={r.versions.map(x=>[String(x.version),'Version '+x.version+' · '+tm(x.at)])}/>}</div>
    {r&&v?<section className="panel task-list"><div className="row"><h2>{code} · Ranking v{v.version}</h2><p>Published {tm(v.at)}</p></div><div className="task-table-wrap"><table className="task-table"><thead><tr><th>Rank</th><th>Team</th><th>Score</th>{(mine||data.me?.role==='Admin')&&criteria.map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{v.rows.map(x=><tr key={x.entry}><td>{x.rank}</td><td>{x.name}</td><td>{x.score}</td>{(mine||data.me?.role==='Admin')&&criteria.map(k=><td key={k}>{x.averages?.[k]||'—'}</td>)}</tr>)}</tbody></table></div>
    {mine&&<><p>Appeal deadline: {tm(r.closes)} (closing instant excluded).</p>{v.rows.filter(x=>data.entries.some(y=>y.id===x.entry&&y.captain===data.me._id)).map(x=>{const a=data.task3.appeals.find(a=>a.code===code&&a.entry===x.entry);return <div className="task-history" key={x.entry}>{a?<p>Appeal #{a.id} · {a.criterion} · {a.status}{a.reason?' · '+a.reason:''}</p>:v.version===r.versions.at(-1).version&&data.clock<r.closes&&<Command api={api} reload={reload} label="Submit appeal" make={v=>({action:'appeal',code,entry:x.entry,criterion:v.criterion,grounds:v.grounds})}><Select name="criterion" label="Disputed criterion" options={[[ '', 'Choose criterion'],...criteria.map(k=>[k,k])]}/><Field label="Written grounds"><textarea required name="grounds" rows="3"/></Field></Command>}</div>})}</>}
    </section>:<Empty>No published competition results yet.</Empty>}
    {mine&&eligible.length>0&&<section className="panel task-list"><h2>Excluded teams</h2>{eligible.map(x=><div className="task-event" key={x.entry}><strong>{x.code} · {x.name}</strong><span>{x.reason}</span></div>)}</section>}
  </>
}
function Finance({data,api,reload}){
  const [org,setOrg]=useState(''),[event,setEvent]=useState(''),[search,setSearch]=useState('')
  const organizerReports=data.task3.report.filter(r=>!org||r.organizer===org)
  const reports=organizerReports.filter(r=>!event||r.code===event)
  const invoices=reports.flatMap(r=>r.invoices).filter(i=>!search.trim()||String(i.entry)===search.trim()||i.payments.some(p=>p.reference.trim().toLowerCase()===search.trim().toLowerCase()))
  const sum=(key)=>reports.reduce((n,r)=>n+r[key],0)
  const counts=['Confirmed','Waiting','Withdrawn','Expired'].map(s=>[s,reports.reduce((n,r)=>n+(r.statusCounts[s]||0),0)])
  return <><div className="panel task-filters"><Select label="Organizer" value={org} onChange={e=>{setOrg(e.target.value);setEvent('')}} options={[[ '', 'All organizers'],...data.users.filter(x=>x.role==='Organizer').map(x=>[x._id,x.name])]}/><Select label="Event" value={event} onChange={e=>setEvent(e.target.value)} options={[[ '', 'All events'],...data.events.filter(e=>organizerReports.some(r=>r.code===e.code)).map(e=>[e.code,e.code+' · '+e.title])]}/><Field label="Find entry ID or payment reference"><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Entry ID or reference"/></Field></div>
  <section className="panel task-list"><h2>Report totals</h2><Metrics items={[...counts,['Verified receipts',money(sum('receipts'))],['Refunds paid',money(sum('refundsPaid'))],['Refunds outstanding',money(sum('refundsOutstanding'))],['Net cash retained',money(sum('netCash'))]]}/></section>
  {invoices.length?invoices.map(i=><Invoice data={data} api={api} reload={reload} i={i} key={i.entry} admin/>):<Empty>No matching invoices.</Empty>}</>
}
function Appeals({data,api,reload}){
  return <>{data.task3.appeals.length?data.task3.appeals.map(a=>{const v=data.task3.rankings.find(r=>r.code===a.code)?.versions.at(-1),row=v?.rows.find(x=>x.entry===a.entry);return <article className="panel task-list" key={a.id}><div className="row"><h2>Appeal #{a.id} · {a.code}</h2><strong>{a.status}</strong></div><p>Entry #{a.entry} · {row?.name} · {a.criterion}</p><p>Submitted {tm(a.at)} · publication v{a.version}</p><p className="task-grounds">{a.grounds}</p><p>Current ranking: v{v?.version} · current average {row?.averages?.[a.criterion]}</p>
      {a.status==='Pending'?<div className="task-two" key={v.version}><Command api={api} reload={reload} label="Accept appeal" make={x=>({action:'acceptAppeal',code:a.code,appeal:a.id,version:v.version,reason:x.reason,score:Number(x.score)})}><Field label="Certified score (0–100)" name="score" type="number" min="0" max="100"/><Field label="Ruling reason"><textarea name="reason" required rows="2"/></Field></Command><Command api={api} reload={reload} label="Reject appeal" make={x=>({action:'rejectAppeal',code:a.code,appeal:a.id,version:v.version,reason:x.reason})}><Field label="Ruling reason"><textarea name="reason" required rows="2"/></Field></Command></div>:<p>{a.reason} · {tm(a.ruledAt)}{a.certifiedScore!==undefined?' · Certified score '+a.certifiedScore:''}</p>}</article>}):<Empty>No appeals.</Empty>}</>
}
function Audit({data}){
  const [code,setCode]=useState(''),[action,setAction]=useState('')
  const records=data.task3.audit.filter(a=>(!code||a.code===code)&&(!action||a.action===action)).slice().reverse()
  return <><div className="panel task-filters"><Select label="Event" value={code} onChange={e=>setCode(e.target.value)} options={[[ '', 'All events'],...data.events.map(e=>[e.code,e.code+' · '+e.title])]}/><Select label="Action" value={action} onChange={e=>setAction(e.target.value)} options={[[ '', 'All actions'],...[...new Set(data.task3.audit.map(a=>a.action))].map(x=>[x,x])]}/></div>{records.length?records.map(a=><article className="panel task-list" key={a.id}><div className="row"><strong>{a.action} {a.code&&'· '+a.code}</strong><span>{tm(a.at)}</span></div><p>{a.actor.name} · {a.actor.role}</p><details><summary>Before-and-after values</summary><div className="task-two"><div><h3>Before</h3><pre>{JSON.stringify(a.before,null,2)}</pre></div><div><h3>After</h3><pre>{JSON.stringify(a.after,null,2)}</pre></div></div></details></article>):<Empty>No matching audit records.</Empty>}</>
}
function Cancellations({data,api,reload}){
  return <section className="panel task-list">{data.events.filter(e=>e.published).map(e=><article className="task-event" key={e.code}><div><strong>{e.code} · {e.title}</strong><Session data={data} e={e}/><p>{e.cancelled?e.cancelled.reason:e.attendanceState==='Not opened'?'Attendance not opened':'Attendance '+e.attendanceState}</p></div>{!e.cancelled&&e.attendanceState==='Not opened'&&<Command api={api} reload={reload} label="Cancel event" make={v=>({action:'cancelEvent',code:e.code,reason:v.reason})}><Field label="Cancellation reason (optional)"><input name="reason"/></Field><label className="task-confirm"><input type="checkbox" required/> Confirm permanent cancellation</label></Command>}</article>)}</section>
}
export function TaskPage({section,...props}){
  const View={'/program':Program,'/results':Results,'/my-schedule':MySchedule,'/statements':Statements,'/venues':Venues,'/finance':Finance,'/appeals':Appeals,'/audit':Audit,'/cancellations':Cancellations,'/event-operations':OrganizerOps,'/judging':Judging}[section]
  return <section className="wrap page task3"><div className="row heading"><h1>{names[section]}</h1>{props.data.me?.role&&<a className="link" href={{Participant:'/participant',Admin:'/admin',Organizer:'/organizer',Judge:'/judging'}[props.data.me.role]}>Dashboard <ArrowRight size={15}/></a>}</div><View {...props}/></section>
}
