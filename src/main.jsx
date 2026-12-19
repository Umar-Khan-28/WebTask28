import React, { createContext, useContext, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  CalendarDays,
  CalendarRange,
  Clock3,
  Layers3,
  Menu,
  X,
  LogOut,
  Search,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Plus,
  Pencil,
  Check,
  UserRound,
  UsersRound,
  GraduationCap,
  Ticket,
  Eye,
  EyeOff,
  CircleCheck,
  Timer,
  Hourglass,
  FilePenLine,
  Gavel,
  Settings2,
  UserRoundCog,
  LoaderCircle,
  Bell,
  LayoutGrid,
  Mail,
  LockKeyhole,
  University,
} from 'lucide-react'
import './style.css'
import {TaskPage,TaskLinks,EventProgramInfo,taskRoutes,taskRoute} from './task3.jsx'

// Keep open tabs consistent after a sign-in or sign-out.
const sessions = typeof BroadcastChannel === 'function' ? new BroadcastChannel('techfest-session') : null
if (sessions) sessions.onmessage = () => location.reload()

const Context = createContext(null)
const useFestival = () => useContext(Context)
const path = location.pathname.replace(/\/+$/, '') || '/'
const nav = {
  Participant: { '/participant': 'Participant Dashboard', '/profile': 'My Profile' },
  Organizer: { '/organizer': 'Organizer Dashboard', '/manage-events': 'Manage Events' },
  Admin: { '/admin': 'Admin Dashboard', '/users': 'Users' },
  Judge: { '/judging': 'Judging' },
}
const states = ['Open', 'Closed', 'Upcoming', 'Draft', 'Canceled']
const formats = ['Workshop', 'Competition']
const roles = Object.keys(nav)
const money = (n) => 'PKR ' + n.toLocaleString('en-US')
const day = (d, year = true) =>
  new Date(d.slice(0, 10) + 'T00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: year ? 'numeric' : undefined,
    timeZone: 'UTC',
  })
const time = (d) => day(d) + ' · ' + d.slice(11) + ' PKT'
function dates(first) {
  const last = new Date(first + 'T00:00Z')
  last.setUTCDate(last.getUTCDate() + 2)
  const end = last.toISOString().slice(0, 10)
  return (
    (first.slice(0, 7) === end.slice(0, 7)
      ? Number(first.slice(8))
      : day(first, first.slice(0, 4) !== end.slice(0, 4))) +
    '–' +
    day(end)
  )
}
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const byClosing = (a, b) => compare(a.closing, b.closing) || compare(a.code, b.code)
const includes = (s, q) => s.toLowerCase().includes(q.trim().toLowerCase())
const detail = (e) => '/events/' + e.code

async function api(url, data, method = 'POST') {
  const response = await fetch(
    '/api/' + url,
    data ? { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : {},
  )
  if (response.status === 204) return
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Request failed.')
  return result
}

function Clock() {
  const { clock } = useFestival()
  return (
    clock && (
      <div className="clock">
        <Clock3 size={19} />
        <div>
          <span>Festival time</span>
          <b>{time(clock)}</b>
        </div>
      </div>
    )
  )
}

function Footer() {
  const { title, first } = useFestival()
  const year = first?.slice(0, 4)
  const festival = title || 'University Technology Festival'
  return (
    <footer className="siteFooter">
      <div className="wrap footerInner">
        <a className="footerBrand" href="/" aria-label="Festival home">
          <img src="/mark.svg" width="25" height="24" alt="" />
          <span>{festival}{year && !festival.includes(year) ? ' ' + year : ''}</span>
        </a>
        <span className="footerProfile">Profile P02 · Pakistan Time (PKT, UTC+05:00)</span>
      </div>
    </footer>
  )
}

function Header() {
  const { me, notices } = useFestival()
  const [open, toggle] = useState(false)
  const links = { '/': 'Home', '/events': 'Events', '/program': 'Program', '/results': 'Results', ...nav[me?.role] }
  const unread = notices?.filter((n) => !n.read).length
  async function logout() {
    try {
      await api('logout', {})
      sessions?.postMessage('changed')
      location.replace('/')
    } catch (e) {
      window.alert(e.message)
    }
  }
  return (
    <header
      className={me ? 'authenticated' : ''}
      onKeyDown={(e) => {
        if (e.key === 'Escape') toggle(false)
      }}
    >
      <div className="wrap bar">
        <a className="brand" href="/">
          <img src="/mark.svg" width="37" height="36" alt="" />
          TechFest
        </a>
        <div className="timeSlot">
          <Clock />
        </div>
        <button
          className="menu"
          aria-expanded={open}
          aria-controls="navigation"
          aria-label="Menu"
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <div id="navigation" className={'navigation ' + (open ? 'shown' : '')}>
          <nav aria-label="Main">
            {Object.entries(links).map(([url, label]) => (
              <a
                key={url}
                aria-current={
                  path === url ||
                  (url === '/events' && path.startsWith('/events/')) ||
                  (url === '/participant' && sections[path])
                    ? 'page'
                    : undefined
                }
                href={url}
              >
                {label}
                {url === '/participant' && !!unread && <span className="unread"> {unread}</span>}
              </a>
            ))}
          </nav>
          <div className="actions">
            {me ? (
              <>
                <span className="identity" title={me.name}>
                  {me.name}
                  <small>
                    {me.role}
                    {me.role === 'Judge' ? ' · ' + me.email : ''}
                  </small>
                </span>
                <button className="outline exit" onClick={logout}>
                  <LogOut size={16} />
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <a href="/sign-in">Sign In</a>
                <a href="/register" className="btn small">
                  Register <ArrowUpRight size={17} />
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

// All nine motifs are in one locally served texture. New events use the same set.
const motifs = [
  /code|coding|program|algorithm|hackathon/i,
  /\bai\b|machine learning|intelligence|neural/i,
  /robot|hardware|mechatron/i,
  /\bui\b|design|interface/i,
  /web|network|internet/i,
  /data|analyti/i,
  /game|gaming|esports/i,
  /innovation|startup|idea/i,
]
function artwork(e) {
  const n = motifs.findIndex((pattern) => pattern.test(e.title))
  return 'art' + (n >= 0 ? n : e.format === 'Competition' ? 8 : 3)
}
function ObjectArt() {
  return <span className="objectArt" aria-hidden="true" />
}
function Badge({ event }) {
  return <span className={'badge ' + event.state}>{event.state}</span>
}
function Meta({ event: e }) {
  return (
    <div className="meta">
      <span>{e.code}</span>
      <i />
      {e.format}
    </div>
  )
}
// Set local coordinates without rendering the entire catalog on each pointer move.
function point(event) {
  const target = event.currentTarget
  if (event.type === 'pointerleave') {
    target.style.removeProperty('--px')
    target.style.removeProperty('--py')
  } else if (event.pointerType === 'mouse' && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    const rect = target.getBoundingClientRect()
    target.style.setProperty('--px', (event.clientX - rect.left) / rect.width - 0.5)
    target.style.setProperty('--py', (event.clientY - rect.top) / rect.height - 0.5)
  }
}
function Cards({ list, compact = false, empty }) {
  if (!list.length) return <div className="empty">{empty || 'No events match your selection.'}</div>
  return (
    <div className="cards">
      {list.map((e) => (
        <a
          href={detail(e)}
          key={e.code}
          className={'card ' + artwork(e)}
          onPointerMove={point}
          onPointerLeave={point}
        >
          <div className="cardTop">
            <ObjectArt />
            <div className="cardCopy">
              <Badge event={e} />
              <h3>{e.title}</h3>
              <Meta event={e} />
              {!compact && (
                <div className="price">
                  <Ticket size={16} />
                  {money(e.fee)}
                </div>
              )}
            </div>
          </div>
          <SpaceInfo e={e} />
          <div className="closing">
            <Clock3 size={16} />
            <span>
              <span className="sr">Closing Time </span>
              {time(e.closing)}
            </span>
            <ArrowUpRight className="go" size={18} />
          </div>
        </a>
      ))}
    </div>
  )
}

function Landscape({ home = false }) {
  return (
    <div className="landscape" aria-hidden="true">
      {!home && <svg className="trails" viewBox="0 0 1983 793" fill="none">
        <path pathLength="100" d="M1301 560 A277 261 0 1 1 1489 553" />
        <path
          pathLength="100"
          d="M1818 794 C1782 730 1513 698 1487 655 S1599 623 1585 596 S1423 570 1410 551"
        />
        <path
          pathLength="100"
          d="M831 795 C870 708 1003 702 1119 677 S1249 622 1136 624 S1124 594 1013 579 S957 568 972 553 S881 528 947 512"
        />
      </svg>}
      <div className="embers">
        {Array.from({ length: 22 }, (_, i) => (
          <i
            key={i}
            style={{
              left: 5 + ((i * 37) % 93) + '%',
              bottom: 5 + ((i * 23) % 55) + '%',
              animationDelay: -(i * 1.27) + 's',
              animationDuration: 5 + (i % 5) + 's',
            }}
          />
        ))}
      </div>
    </div>
  )
}

function FestivalInfo({ count = false }) {
  const { first, published } = useFestival()
  return (
    <div className="info">
      {first && (
        <span>
          <CalendarDays size={19} />
          {dates(first)}
        </span>
      )}
      {count && (
        <span>
          <Layers3 size={19} />
          {published.length} published {published.length === 1 ? 'event' : 'events'}
        </span>
      )}
    </div>
  )
}
function FestivalTitle({ home = false }) {
  const { title } = useFestival()
  const words = (title || 'University Technology Festival').split(/\s+/)
  const last = words.pop()
  return (
    <>
      <div className="eyebrow">{home && <h1>Home</h1>}Profile P02</div>
      <h2 className="festivalTitle">
        {home ? words.map((word, i) => (
          <React.Fragment key={i}>
            <span className="titleWord" style={{ '--word': Math.min(i, 6) }}>{word}</span>{' '}
          </React.Fragment>
        )) : words.join(' ') + ' '}
        <em className={home ? 'titleWord' : undefined} style={home ? { '--word': Math.min(words.length, 6) } : undefined}>{last}</em>
      </h2>
    </>
  )
}
function Home() {
  const { published, clock, me } = useFestival()
  const deadlines = published
    .filter((e) => e.closing > clock && !e.cancelled)
    .sort(byClosing)
    .slice(0, 3)
  return (
    <>
      <section className="hero">
        <Landscape home />
        <div className="wrap stage">
          <div className="intro">
            <FestivalTitle home />
            <FestivalInfo count />
            <a className="btn browse" href="/events">
              Browse Events <ArrowRight size={19} />
            </a>
            {me?.role === 'Judge' && (
              <p className="judge">
                {me.name} · Judge · {me.email}
              </p>
            )}
          </div>
        </div>
      </section>
      <section className="wrap deadlines">
        <div className="row sectionTitle">
          <h2>Registration deadlines</h2>
          <a className="link" href="/events">
            View all events <ArrowRight size={17} />
          </a>
        </div>
        <Cards list={deadlines} compact empty="No upcoming registration deadlines." />
      </section>
    </>
  )
}

function Page({ title, children, narrow = false, action }) {
  return (
    <section className={'wrap page ' + (narrow ? 'narrow' : '')}>
      <div className="row heading">
        <h1>{title}</h1>
        {action}
      </div>
      {children}
    </section>
  )
}
function Field({ label, values, children, icon: Icon, ...attrs }) {
  return (
    <div className={Icon ? 'field hasIcon' : 'field'}>
      <label htmlFor={attrs.id || attrs.name}>{label}</label>
      {Icon && <Icon size={18} aria-hidden="true" />}
      {values ? (
        <select id={attrs.name} {...attrs}>
          {values.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      ) : (
        children || <input id={attrs.name} required {...attrs} />
      )}
    </div>
  )
}
function Find({ label, value, onChange }) {
  return (
    <label className="find">
      <Search size={18} />
      <input
        aria-label={label}
        type="search"
        value={value}
        placeholder={label}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
function Catalog() {
  const { published } = useFestival()
  const [options, set] = useState(() => Object.fromEntries(new URLSearchParams(location.search)))
  const { q = '', format = '', state = '', sort = '' } = options
  const list = published.filter(
    (e) => includes(e.title, q) && (!format || e.format === format) && (!state || e.state === state),
  )
  const [key, dir] = sort.split('-')
  list.sort((a, b) =>
    ['fee', 'closing'].includes(key)
      ? compare(a[key], b[key]) * (dir === 'desc' ? -1 : 1) || compare(a.code, b.code)
      : states.indexOf(a.state) - states.indexOf(b.state) || byClosing(a, b),
  )
  const pages = Math.ceil(list.length / 6)
  const page = Math.max(1, Math.min(Number.parseInt(options.page) || 1, pages))
  function change(k, v) {
    const next = k ? { ...options, page: 1, [k]: v } : {}
    const params = new URLSearchParams(
      Object.entries(next).filter(([name, x]) => x && (name !== 'page' || x !== 1)),
    )
    history.replaceState(null, '', path + (params.size ? '?' + params : ''))
    set(next)
    if (k === 'page') window.scrollTo(0, 0)
  }
  return (
    <Page
      title="Events"
      action={
        <p className="count" aria-live="polite">
          {list.length} {list.length === 1 ? 'result' : 'results'}
        </p>
      }
    >
      <div className="tools filters">
        <Find label="Search by title" value={q} onChange={(v) => change('q', v)} />
        <select aria-label="Format" value={format} onChange={(e) => change('format', e.target.value)}>
          <option value="">All formats</option>
          {formats.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <select aria-label="State" value={state} onChange={(e) => change('state', e.target.value)}>
          <option value="">All states</option>
          {states.filter(v=>v!=='Draft').map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <select aria-label="Sort" value={sort} onChange={(e) => change('sort', e.target.value)}>
          <option value="">Default order</option>
          <option value="fee-asc">Fee · Low to high</option>
          <option value="fee-desc">Fee · High to low</option>
          <option value="closing-asc">Closing time · Earliest</option>
          <option value="closing-desc">Closing time · Latest</option>
        </select>
        <button className="link" onClick={() => change()}>
          Clear Filters
        </button>
      </div>
      <Cards list={list.slice((page - 1) * 6, page * 6)} />
      {pages > 1 && (
        <div className="pager">
          <button className="outline" disabled={page === 1} onClick={() => change('page', page - 1)}>
            <ChevronLeft size={16} /> Previous
          </button>
          {page} / {pages}
          <button className="outline" disabled={page === pages} onClick={() => change('page', page + 1)}>
            Next <ChevronRight size={16} />
          </button>
        </div>
      )}
    </Page>
  )
}

function Details() {
  const data = useFestival()
  const { events, me } = data
  const e = events.find((item) => detail(item) === path)
  const back = e && !e.published ? (me?.role === 'Admin' ? '/admin' : '/manage-events') : '/events'
  return (
    <Page
      title="Event Details"
      action={
        <a className="link" href={back}>
          <ArrowLeft size={17} />
          {nav[me?.role]?.[back] || 'Events'}
        </a>
      }
    >
      {!e ? (
        <Notice error="Event unavailable or you do not have access." />
      ) : (
        <article className={'panel details ' + artwork(e)}>
          <div className="poster">
            <ObjectArt />
            <Badge event={e} />
          </div>
          <div className="summary">
            <Meta event={e} />
            <h2>{e.title}</h2>
            <p>{e.description}</p>
            <div className="by">
              <UserRound size={17} /> Organizer <strong>{e.organizer}</strong>
            </div>
            <dl>
              <div>
                <dt>
                  <UsersRound />
                  Capacity
                </dt>
                <dd>
                  {e.capacity} {e.format === 'Workshop' ? 'attendee' : 'team'}
                  {e.capacity !== 1 && 's'}
                </dd>
              </div>
              <div>
                <dt>
                  <Ticket />
                  Entry Fee
                </dt>
                <dd>{money(e.fee)}</dd>
              </div>
              <div>
                <dt>
                  <Clock3 />
                  Opening Time
                </dt>
                <dd>{time(e.opening)}</dd>
              </div>
              <div>
                <dt>
                  <Clock3 />
                  Closing Time
                </dt>
                <dd>{time(e.closing)}</dd>
              </div>
            </dl>
          </div>
        </article>
      )}
      {e && <EventProgramInfo data={data} e={e} />}
      {e && <Participation e={e} />}
    </Page>
  )
}
function Notice({ error, success }) {
  if (error)
    return (
      <div role="alert" className="notice error">
        <CircleAlert size={18} />
        {error}
      </div>
    )
  return (
    success && (
      <div role="status" className="notice">
        <Check size={18} />
        {success}
      </div>
    )
  )
}

// All forms show server validation in place and keep their input on failure.
function Form({ children, submit, save, success, style = 'panel', reset = false, cancel }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  async function send(event) {
    event.preventDefault()
    const form = event.currentTarget
    setBusy(true)
    setError('')
    setDone(false)
    try {
      await submit(Object.fromEntries(new FormData(form)))
      if (reset) form.reset()
      setDone(true)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form
      className={style + ' form'}
      onSubmit={send}
      onInput={() => {
        setDone(false)
        setError('')
      }}
    >
      {children}
      <Notice error={error} success={done && success} />
      <div className="buttons">
        <button className="btn" disabled={busy}>
          {busy && <LoaderCircle className="spin" size={17} />}
          {save}
        </button>
        {cancel && (
          <button className="outline" type="button" disabled={busy} onClick={cancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

function Password({ login }) {
  const [visible, set] = useState(false)
  return (
    <Field label="Password" name="password" icon={LockKeyhole}>
      <div className="password">
        <input
          required
          id="password"
          name="password"
          type={visible ? 'text' : 'password'}
          autoComplete={login ? 'current-password' : 'new-password'}
        />
        <button
          type="button"
          onClick={() => set(!visible)}
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </Field>
  )
}

function Account({ mode }) {
  const { reload } = useFestival()
  const admin = mode === 'Create User'
  const login = mode === 'Sign In'
  async function submit(data) {
    if (admin) {
      await api('users', data)
      await reload()
      return
    }
    await api(login ? 'login' : 'register', data)
    sessions?.postMessage('changed')
    const { me } = await api('data')
    location.replace(Object.keys(nav[me.role])[0] || '/')
  }
  const form = (
    <Form submit={submit} save={mode} reset={admin} success={admin ? 'User created.' : ''}>
      {admin ? (
        <h2 className="panelTitle">
          <UserRoundCog />
          {mode}
        </h2>
      ) : (
        <h1>{mode}</h1>
      )}
      {!login && <Field label="Name" name="name" autoComplete="name" icon={UserRound} />}
      <Field label="Email" name="email" type="email" autoComplete="email" icon={Mail} />
      <Password login={login} />
      {mode === 'Register' && (
        <>
          <Field label="University" name="university" icon={University} autoComplete="organization" />
          <Field label="Academic Division" name="division" icon={GraduationCap} values={['A', 'B', 'C']} />
        </>
      )}
      {admin && <Field label="Role" name="role" icon={UserRoundCog} values={['Organizer', 'Judge']} />}
      {!admin && (
        <div className="alternate">
          {login ? 'New participant?' : 'Already registered?'}{' '}
          <a className="link" href={login ? '/register' : '/sign-in'}>
            {login ? 'Register' : 'Sign In'}
          </a>
        </div>
      )}
    </Form>
  )
  return admin ? (
    form
  ) : (
    <section className="account wrap">
      <div className="accountArt">
        <Landscape />
        <div>
          <FestivalTitle />
          <FestivalInfo />
        </div>
      </div>
      {form}
    </section>
  )
}

function Profile() {
  const { me, reload } = useFestival()
  return (
    <Page title="My Profile" narrow>
      <Form
        submit={async (data) => {
          await api('profile', data, 'PATCH')
          await reload()
        }}
        save="Save"
        success="Profile saved."
      >
        <Field label="Name" name="name" icon={UserRound} defaultValue={me.name} />
        <Field label="University" name="university" icon={University} defaultValue={me.university} />
        <Field label="Email" name="email" icon={Mail} value={me.email} disabled />
        <Field label="Academic Division" name="division" icon={GraduationCap} value={me.division} disabled />
      </Form>
    </Page>
  )
}

function Avatar({ person }) {
  return (
    <span className={'avatar ' + person.role} aria-hidden="true">
      {person.name
        .split(/\s+/)
        .slice(0, 2)
        .map((n) => n[0])
        .join('')
        .toUpperCase()}
    </span>
  )
}
const sections = {
  '/participant': ['Overview', LayoutGrid],
  '/teams': ['My Teams', UsersRound],
  '/invitations': ['Invitations', Mail],
  '/entries': ['My Entries', Ticket],
  '/notifications': ['Notifications', Bell],
}
function Hub() {
  const { notices, used } = useFestival()
  const unread = notices.filter((n) => !n.read).length
  return (
    <div className="hub">
      <div className="pass">
        <div>
          <strong>{4 - used} of 4 remaining</strong>
          <p>{used} confirmed · Festival allowance</p>
        </div>
        <div className="ticks" aria-hidden="true">
          {[0, 1, 2, 3].map((n) => (
            <i key={n} className={n < used ? 'taken' : ''} />
          ))}
        </div>
      </div>
      <div className="tabs">
        {Object.entries(sections).map(([url, [label, Icon]]) => (
          <a key={url} href={url} aria-current={path === url ? 'page' : undefined}>
            <Icon size={17} aria-hidden="true" />
            {label}
            {url === '/notifications' && <span className={unread ? 'unread' : ''}> ({unread})</span>}
          </a>
        ))}
      </div>
    </div>
  )
}
function Action({ label, action, code, id, team, children }) {
  const { reload } = useFestival()
  return (
    <Form
      style={'command ' + action}
      reset
      save={label}
      submit={async (fields) => {
        await api('participate', { action, code, id, team, ...fields })
        await reload()
      }}
    >
      {children}
    </Form>
  )
}
function SpaceInfo({ e }) {
  return e.free === undefined ? null : (
    <div className="spaceInfo">
      <span>
        {e.free} of {e.capacity} vacant
      </span>
      <span>{e.waiting} waiting</span>
      {e.mine && (
        <strong className="decision" data-status={e.mine}>
          {e.mine}
        </strong>
      )}
    </div>
  )
}
function Entry({ x, e, owner = false, position }) {
  const { me, people } = useFestival()
  const live = ['Waiting', 'Confirmed'].includes(x.status)
  return (
    <article className="claim">
      <div className="lineup">
        <a className="link" href={detail(e)}>
          {x.code} · {x.name || e.title}
        </a>
        <strong className="decision" data-status={x.status}>
          {x.status}
        </strong>
      </div>
      <p className="entryId">
        {position && <b>Queue #{position} · </b>}Entry #{x.id} · Division {x.division}
      </p>
      {x.team && (
        <>
          <p>Captain · {people[x.captain]}</p>
          <p>Original roster · {x.members.map((id) => people[id]).join(', ')}</p>
        </>
      )}
      {!x.team && <p>Entrant · {people[x.captain]}</p>}
      <div className="timing">
        <span>
          <Clock3 size={15} /> Submitted {time(x.submitted)}
        </span>
        {x.confirmed && (
          <span>
            <CircleCheck size={15} /> Confirmed {time(x.confirmed)}
          </span>
        )}
      </div>
      {x.reason && <p>Withdrawal reason · {x.reason}</p>}
      {!owner && x.confirmed && <a className="link" href="/statements">View statement →</a>}
      {!!x.blocked?.length && (
        <p className="blocked">At limit (4/4) · {x.blocked.map((id) => people[id]).join(', ')}</p>
      )}
      {!!x.clashes?.length && <p className="blocked">Schedule conflict · {x.clashes.map(c=>c.code+' ('+c.members.map(id=>people[id]).join(', ')+')').join('; ')}</p>}
      {live && e.state === 'Open' && (owner || me._id === x.captain) && (
        <Action label="Withdraw" action="withdraw" code={x.code} id={x.id}>
          {owner && <Field name="reason" id={'reason' + x.id} label="Withdrawal reason" />}
        </Action>
      )}
    </article>
  )
}
function Team({ t, e }) {
  const { people, me, invites } = useFestival()
  const captain = t.captain === me._id
  const unlocked = t.status === 'Not entered' && e.state === 'Open'
  const pending = invites.filter((i) => i.team === t.id && i.status === 'Pending')
  return (
    <article className="claim team">
      <div className="lineup">
        <a className="link" href={detail(e)}>
          {e.code} · {t.name}
        </a>
        <strong className="decision" data-status={t.status}>
          {t.status}
        </strong>
      </div>
      <div className="roster">
        <div>
          <h3>
            <UsersRound size={17} />
            Accepted roster · {t.members.length}/5
          </h3>
          {t.members.map((id) => (
            <div key={id} className="member">
              <span>{people[id]}</span>
              {id === t.captain && <strong>Captain</strong>}
            </div>
          ))}
          {unlocked && captain && t.members.length > 1 && (
            <Action label="Transfer Captaincy" action="transfer" team={t.id} code={e.code}>
              <Field label="New captain" id={'new' + t.id}>
                <select id={'new' + t.id} name="member" required defaultValue="">
                  <option value="" disabled>
                    Select a member
                  </option>
                  {t.members
                    .filter((id) => id !== me._id)
                    .map((id) => (
                      <option value={id} key={id}>
                        {people[id]}
                      </option>
                    ))}
                </select>
              </Field>
            </Action>
          )}
        </div>
        <div>
          <h3>
            <Mail size={17} />
            Outstanding invitations · {pending.length}
          </h3>
          {pending.map((i) => (
            <div className="member" key={i.id}>
              <span>{people[i.to]}</span>
              {captain && unlocked && (
                <Action label="Revoke" action="revoke" team={t.id} code={e.code} id={i.id} />
              )}
            </div>
          ))}
          {unlocked && captain && t.members.length < 5 && (
            <Action label="Invite" action="invite" team={t.id} code={e.code}>
              <Field name="email" id={'email' + t.id} label="Participant email" type="email" />
            </Action>
          )}
        </div>
      </div>
      {unlocked && !captain && <Action label="Leave Team" action="leave" team={t.id} code={e.code} />}
      {unlocked &&
        captain &&
        (t.members.length < 3 ? (
          <p>At least 3 accepted members are required to enter.</p>
        ) : (
          <Action
            label={e.free ? 'Enter Team' : 'Join Waiting List'}
            action="enter"
            team={t.id}
            code={e.code}
          />
        ))}
    </article>
  )
}
function Participation({ e }) {
  const { me, teams, entries, used } = useFestival()
  if (!me || !['Participant','Organizer'].includes(me.role) || (me.role==='Organizer'&&!e.own) || e.free === undefined) return null
  const owner = me.role === 'Organizer'
  const t = teams?.find((t) => t.code === e.code)
  const active = entries?.find((x) => x.code === e.code && ['Waiting', 'Confirmed'].includes(x.status))
  return (
    <section className="panel ledger">
      <div className="lineup">
        <h2>{owner ? 'Event entries' : 'Registration'}</h2>
        <strong>{owner ? e.occupied + ' occupied' : 4 - used + ' of 4 remaining'}</strong>
      </div>
      <SpaceInfo e={e} />
      {owner ? (
        e.claims.length ? (
          e.claims.map((x, n) => (
            <Entry key={x.id} e={e} x={x} owner position={x.status === 'Waiting' ? n + 1 : null} />
          ))
        ) : (
          <p>No entries yet.</p>
        )
      ) : (
        <>
          {t && <Team e={e} t={t} />}
          {active ? (
            <Entry e={e} x={active} />
          ) : (
            e.state === 'Open' &&
            !t &&
            (e.format === 'Workshop' ? (
              <Action action="enter" label={e.free ? 'Request Place' : 'Join Waiting List'} code={e.code} />
            ) : (
              <>
                <Action action="create" label="Create Team" code={e.code}>
                  <Field label="Team name" name="name" />
                </Action>
                <a className="link" href="/invitations">
                  Review invitations →
                </a>
              </>
            ))
          )}
        </>
      )}
    </section>
  )
}
function Workspace() {
  const { teams, events, entries, notices, me, people, invites } = useFestival()
  const event = (x) => events.find((e) => e.code === x.code)
  const groups = path === '/invitations' ? ['Received', 'Sent'] : ['']
  return (
    <Page
      title={sections[path][0]}
      action={
        <a className="link" href="/events">
          Browse Events →
        </a>
      }
    >
      <Hub />
      {groups.map((group) => {
        const list = group
          ? invites.filter((i) => (group === 'Sent' ? i.from : i.to) === me._id)
          : path === '/teams'
            ? teams
            : path === '/entries'
              ? entries
              : notices
        return (
          <section key={group} className="ledger panel">
            {group && <h2>{group}</h2>}
            {!list.length && (
              <p>
                {path === '/teams' ? 'Open a competition in Events to create a team.' : 'No records yet.'}
              </p>
            )}
            {list.map((x) => {
              if (path === '/teams') return <Team key={x.id} t={x} e={event(x)} />
              if (path === '/entries') return <Entry key={x.id} x={x} e={event(x)} />
              const status = group ? x.status : x.read ? 'Read' : 'Unread'
              return (
                <article className="claim" key={x.id}>
                  <div className="lineup">
                    <a href={detail(event(x))} className="link">
                      {x.code} · {x.name || event(x).title}
                      {x.entry ? ' · Entry #' + x.entry : ''}
                    </a>
                    <strong className="decision" data-status={status}>
                      {status}
                    </strong>
                  </div>
                  <p>{time(x.at)}</p>
                  {group ? (
                    <>
                      <p>
                        From {people[x.from]} to {people[x.to]}
                      </p>
                      {x.resolved && (
                        <p>
                          {x.status} · {time(x.resolved)}
                        </p>
                      )}
                      {x.status === 'Pending' && (
                        <div className="buttons">
                          {(group === 'Received'
                            ? ['Accept', 'Decline']
                            : teams.some((t) => t.id === x.team && t.captain === me._id)
                              ? ['Revoke']
                              : []
                          ).map((label) => (
                            <Action
                              key={label}
                              label={label}
                              action={label.toLowerCase()}
                              team={x.team}
                              code={x.code}
                              id={x.id}
                            />
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <p>{x.action}</p>
                      {!x.read && <Action label="Mark as Read" action="read" id={x.id} />}
                    </>
                  )}
                </article>
              )
            })}
          </section>
        )
      })}
    </Page>
  )
}

function Participant() {
  const { me, published } = useFestival()
  return (
    <Page title="Participant Dashboard">
      <Hub />
      <TaskLinks role="Participant"/>
      <div className="panel row personal">
        <Avatar person={me} />
        <div>
          <h2>{me.name}</h2>
          <p>
            {me.email} · {me.university} · Division {me.division}
          </p>
        </div>
        <a href="/profile" className="outline">
          My Profile <ArrowUpRight size={16} />
        </a>
      </div>
      <h2 className="sectionTitle">Open events</h2>
      <Cards
        list={published.filter((e) => e.state === 'Open').sort(byClosing)}
        empty="No events are open for registration."
      />
    </Page>
  )
}

const tileIcons = {
  Open: CircleCheck,
  Closed: Timer,
  Upcoming: Hourglass,
  Draft: FilePenLine,
  Participant: GraduationCap,
  Organizer: CalendarRange,
  Admin: Settings2,
  Judge: Gavel,
  Canceled: CircleAlert,
}
function Totals({ labels, list, field }) {
  return (
    <div className="totals">
      {labels.map((label) => {
        const Icon = tileIcons[label]
        return (
          <div className={'panel ' + label} key={label}>
            <span className="tileLabel">
              <Icon size={20} />
              {label}
            </span>
            <b>{list.filter((x) => x[field] === label).length}</b>
          </div>
        )
      })}
    </div>
  )
}

function Organizer() {
  const { events } = useFestival()
  const owned = events.filter((e) => e.own)
  return (
    <Page title="Organizer Dashboard">
      <TaskLinks role="Organizer"/>
      <Totals labels={states} list={owned} field="state" />
      <div className="row sectionTitle">
        <h2>My events</h2>
        <a href="/manage-events" className="link">
          Manage Events <ArrowRight size={17} />
        </a>
      </div>
      <Records list={owned} />
    </Page>
  )
}

function Records({ list, manage = false, edit }) {
  const { reload, clock, me } = useFestival()
  const [failure, fail] = useState(null)
  const [saving, setSaving] = useState('')
  async function publish(e) {
    fail(null)
    setSaving(e.code)
    try {
      await api('events/' + e.code + '/' + (e.published ? 'unpublish' : 'publish'), {})
      await reload()
    } catch (err) {
      fail({ code: e.code, message: err.message })
    } finally {
      setSaving('')
    }
  }
  if (!list.length) return <div className="empty">No matching events.</div>
  return (
    <div className="records">
      {list.map((e) => (
        <article className="panel record" key={e.code}>
          <div className="recordContent">
            <a className="recordTitle" href={detail(e)}>
              <span className={'thumb ' + artwork(e)}>
                <ObjectArt />
              </span>
              <div>
                <Meta event={e} />
                <h3>{e.title}</h3>
              </div>
            </a>
            <div>
              <Badge event={e} />
              {e.own && (
                <a className="link claimsLink" href={detail(e)}>
                  Entries →
                </a>
              )}
            </div>
            <div className="schedule">
              {me.role === 'Admin' ? <span>{e.organizer}</span> : <span>Closing Time</span>}
              {time(e.closing)}
            </div>
            {manage && !e.cancelled ? (
              <div className="buttons">
                <button className="outline" onClick={() => edit(e)}>
                  <Pencil size={15} />
                  Edit
                </button>
                {clock < e.opening && (
                  <button
                    className={'small ' + (e.published ? 'outline' : 'btn')}
                    disabled={!!saving}
                    onClick={() => publish(e)}
                  >
                    {saving === e.code && <LoaderCircle className="spin" size={16} />}
                    {e.published ? 'Unpublish' : 'Publish'}
                  </button>
                )}
              </div>
            ) : (
              <ArrowUpRight className="go" size={18} />
            )}
          </div>
          {failure?.code === e.code && <Notice error={failure.message} />}
          {manage && !e.published && clock >= e.opening && (
            <small>Set a future opening time to publish this draft.</small>
          )}
        </article>
      ))}
    </div>
  )
}

function EventForm({ event: e, close }) {
  const { reload } = useFestival()
  const fixed = ['Open', 'Closed'].includes(e?.state)
  async function submit(data) {
    if (!fixed) {
      data.capacity = Number(data.capacity)
      data.fee = Number(data.fee)
    }
    await api(e ? 'events/' + e.code : 'events', data, e ? 'PATCH' : 'POST')
    await reload()
    close()
  }
  return (
    <Form submit={submit} save="Save" cancel={close}>
      <h2 className="panelTitle">
        <FilePenLine />
        {e ? 'Edit ' + e.code : 'Create Event'}
      </h2>
      {fixed && <small>Only the title and description can change after registration opens.</small>}
      <div className="two">
        <Field
          label="Event Code"
          name="code"
          disabled={!!e}
          defaultValue={e?.code}
          placeholder="Uppercase letters and digits"
        />
        <Field label="Title" name="title" defaultValue={e?.title} />
      </div>
      <Field label="Description" name="description">
        <textarea required id="description" rows="3" name="description" defaultValue={e?.description} />
      </Field>
      <div className="three">
        <Field label="Format" name="format" disabled={fixed} values={formats} defaultValue={e?.format} />
        <Field
          label="Capacity"
          name="capacity"
          type="number"
          min="1"
          max="22"
          disabled={fixed}
          defaultValue={e?.capacity}
          placeholder="1–22 entries"
        />
        <Field
          label="Entry Fee"
          name="fee"
          type="number"
          min="0"
          max="4000"
          disabled={fixed}
          defaultValue={e?.fee}
          placeholder="PKR 0–4,000"
        />
      </div>
      <div className="two">
        <Field
          label="Opening Time"
          name="opening"
          type="datetime-local"
          disabled={fixed}
          defaultValue={e?.opening}
        />
        <Field
          label="Closing Time"
          name="closing"
          type="datetime-local"
          disabled={fixed}
          defaultValue={e?.closing}
        />
      </div>
      <small>All times are in Pakistan time (PKT).</small>
    </Form>
  )
}

function Manage() {
  const { events } = useFestival()
  const [q, search] = useState('')
  const query = new URLSearchParams(location.search)
  const [editing, edit] = useState(query.get('edit') || (query.has('create') ? 'new' : null))
  const event = events.find((e) => e.own && e.code === editing)
  const owned = events.filter((e) => e.own && (includes(e.title, q) || includes(e.code, q)))
  function show(e) {
    history.replaceState(null, '', path + (e ? '?edit=' + e.code : e === false ? '?create' : ''))
    edit(e ? e.code : e === false ? 'new' : null)
    window.scrollTo(0, 0)
  }
  return (
    <Page title="Manage Events" narrow={!!editing}>
      {editing ? (
        editing === 'new' || event ? (
          <EventForm
            event={event}
            close={() => {
              show(null)
              search('')
            }}
          />
        ) : (
          <>
            <Notice error="Event unavailable or you do not have access." />
            <a className="link" href={path}>
              Manage Events
            </a>
          </>
        )
      ) : (
        <>
          <div className="tools">
            <Find label="Search by title or code" value={q} onChange={search} />
            <button className="btn" onClick={() => show(false)}>
              <Plus size={18} />
              Create Event
            </button>
          </div>
          <Records list={owned} manage edit={show} />
        </>
      )}
    </Page>
  )
}
function Admin() {
  const { clock, first, title, locked, events, users, reload } = useFestival()
  const drafts = events.filter((e) => !e.published)
  return (
    <Page title="Admin Dashboard">
      <TaskLinks role="Admin"/>
      <div className="two">
        <Form
          save="Save"
          success="Festival saved."
          submit={async (data) => {
            await api('festival', { ...data, first: data.first || first }, 'PUT')
            await reload()
          }}
        >
          <h2 className="panelTitle">
            <CalendarRange />
            Festival
          </h2>
          <Field label="Festival Title" name="title" defaultValue={title} />
          <Field
            label="First Festival Date"
            name="first"
            type="date"
            disabled={locked}
            defaultValue={first}
          />
          {!clock && <Field label="Initial Festival Clock" name="clock" type="datetime-local" />}
          {first && (
            <small>
              {dates(first)}
              {locked && ' · Dates permanently locked'}
            </small>
          )}
        </Form>
        {clock && (
          <Form
            save="Advance Clock"
            success="Festival clock advanced."
            submit={async (data) => {
              await api('clock', data)
              await reload()
            }}
          >
            <h2 className="panelTitle">
              <Clock3 />
              Festival clock
            </h2>
            <Field label="Festival Clock" name="clock" type="datetime-local" defaultValue={clock} />
            <small>Select a later date and time in PKT. This cannot be reversed.</small>
          </Form>
        )}
      </div>
      <h2 className="sectionTitle">Events by state</h2>
      <Totals labels={states} list={events} field="state" />
      {drafts.length > 0 && (
        <>
          <h2 className="sectionTitle">Drafts</h2>
          <Records list={drafts} />
        </>
      )}
      <div className="row sectionTitle">
        <h2>Accounts by role</h2>
        <a className="link" href="/users">
          Users <ArrowRight size={16} />
        </a>
      </div>
      <Totals labels={roles} list={users} field="role" />
    </Page>
  )
}

function Users() {
  const { users } = useFestival()
  const [q, search] = useState('')
  const [role, filter] = useState('')
  const list = users.filter(
    (u) => (!role || u.role === role) && (includes(u.name, q) || includes(u.email, q)),
  )
  return (
    <Page title="Users">
      <div className="userLayout">
        <Account mode="Create User" />
        <section>
          <div className="tools">
            <Find label="Search by name or email" value={q} onChange={search} />
            <select aria-label="Filter by role" value={role} onChange={(e) => filter(e.target.value)}>
              <option value="">All roles</option>
              {roles.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
          <div className="panel">
            {list.map((u) => (
              <div className="userRow" key={u._id}>
                <Avatar person={u} />
                <div>
                  {u.name}
                  <small>{u.email}</small>
                </div>
                <span className={'role ' + u.role}>{u.role}</span>
              </div>
            ))}
            {!list.length && 'No matching users.'}
          </div>
        </section>
      </div>
    </Page>
  )
}
const pages = {
  '/': Home,
  '/events': Catalog,
  '/profile': Profile,
  '/participant': Participant,
  '/admin': Admin,
  '/users': Users,
  '/organizer': Organizer,
  '/manage-events': Manage,
}
function Route() {
  const data = useFestival()
  const { me } = data
  const section=taskRoute(path)
  if(section){
    const role=taskRoutes[section]
    if(role==='Public'||me?.role===role)return <TaskPage section={section} path={path} data={data} api={api} reload={data.reload}/>
    return <Page title="Access denied"><Notice error={me?'Your account cannot access this view.':'Sign in to access this view.'}/>{!me&&<a className="link" href="/sign-in">Sign In</a>}</Page>
  }
  if (path === '/sign-in' || path === '/register')
    return <Account mode={path === '/register' ? 'Register' : 'Sign In'} />
  if (path.startsWith('/events/')) return <Details />
  const View = pages[path] || (sections[path] && Workspace)
  if (!View)
    return (
      <Page title="Page not found">
        <a className="link" href="/">
          Home
        </a>
      </Page>
    )
  const allowed = sections[path] ? me?.role === 'Participant' : nav[me?.role]?.[path]
  if (!['/', '/events'].includes(path) && !allowed)
    return (
      <Page title="Access denied">
        <Notice error={me ? 'Your account cannot access this view.' : 'Sign in to access this view.'} />
        {!me && (
          <a className="link" href="/sign-in">
            Sign In
          </a>
        )}
      </Page>
    )
  return <View />
}
function App() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  async function reload() {
    setData(await api('data'))
  }
  useEffect(() => {
    reload().catch((e) => setError(e.message))
    const restore = (event) => {
      if (event.persisted) location.reload()
    }
    window.addEventListener('pageshow', restore)
    return () => window.removeEventListener('pageshow', restore)
  }, [])
  if (!data)
    return (
      <div className="wrap page">
        {error ? <Notice error={error} /> : <div className="loading" role="status" aria-label="Loading" />}
      </div>
    )
  return (
    <Context.Provider value={{ ...data, reload, published: data.events.filter((e) => e.published) }}>
      <Header />
      <main>
        <Route />
      </main>
      <Footer />
    </Context.Provider>
  )
}
createRoot(document.getElementById('root')).render(<App />)
