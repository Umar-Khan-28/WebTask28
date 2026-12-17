import React, { createContext, useContext, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowUpRight,
  Layers,
  Clock3,
  CalendarDays,
  Menu,
  X,
  LogOut,
  Search,
  CodeXml,
  BrainCircuit,
  Bot,
  Trophy,
  PanelsTopLeft,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Plus,
  Pencil,
  Check,
} from 'lucide-react'
import './style.css'
import Artwork from './Artwork.jsx'

const Context = createContext(null)
const useFestival = () => useContext(Context)
const path = location.pathname.replace(/\/+$/, '') || '/'
const nav = {
  Participant: { '/participant': 'Participant Dashboard', '/profile': 'My Profile' },
  Organizer: { '/organizer': 'Organizer Dashboard', '/manage-events': 'Manage Events' },
  Admin: { '/admin': 'Admin Dashboard', '/users': 'Users' },
  Judge: {},
}
const states = ['Open', 'Closed', 'Upcoming', 'Draft']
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

function Header() {
  const { me } = useFestival()
  const [open, toggle] = useState(false)
  const links = { '/': 'Home', '/events': 'Events', ...nav[me?.role] }
  async function logout() {
    try {
      await api('logout', {})
      location.replace('/')
    } catch (e) {
      window.alert(e.message)
    }
  }
  return (
    <header>
      <div className="wrap bar">
        <a className="brand" href="/">
          <Layers size={31} strokeWidth={2.5} />
          TechFest
        </a>
        <button className="menu" aria-expanded={open} aria-label="Menu" onClick={() => toggle(!open)}>
          {open ? <X /> : <Menu />}
        </button>
        <div className={'navigation ' + (open ? 'shown' : '')}>
          <nav>
            {Object.entries(links).map(([url, label]) => (
              <a
                key={url}
                aria-current={
                  path === url || (url === '/events' && path.startsWith('/events/')) ? 'page' : undefined
                }
                href={url}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="actions">
            {me ? (
              <>
                <span className="identity">
                  {me.name}
                  <small>
                    {me.role}
                    {me.role === 'Judge' ? ' · ' + me.email : ''}
                  </small>
                </span>
                <button className="exit" onClick={logout}>
                  <LogOut size={16} />
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <a href="/sign-in">Sign In</a>
                <a className="btn mint small" href="/register">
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

function Badge({ event }) {
  return <span className={'badge ' + event.state}>{event.state}</span>
}
function EventIcon({ event: e }) {
  const Icon = /robot/i.test(e.title)
    ? Bot
    : /\bai\b/i.test(e.title)
      ? BrainCircuit
      : /code|web/i.test(e.title)
        ? CodeXml
        : e.format === 'Competition'
          ? Trophy
          : PanelsTopLeft
  return (
    <span className={'eventIcon ' + (Icon === Bot ? 'peach' : e.format === 'Workshop' ? 'purple' : 'aqua')}>
      <Icon size={25} />
    </span>
  )
}
function Cards({ list, compact = false }) {
  if (!list.length)
    return (
      <div className="empty">
        {compact ? 'No upcoming registration deadlines.' : 'No events match your selection.'}
      </div>
    )
  return (
    <div className="cards">
      {list.map((e) => (
        <a href={detail(e)} className="card" key={e.code}>
          <div className="row">
            <EventIcon event={e} />
            <Badge event={e} />
          </div>
          <div className="meta">
            {e.code} <span>·</span> {e.format}
          </div>
          <h3>{e.title}</h3>
          {!compact && <p className="price">{money(e.fee)}</p>}
          <div className="closing">
            <Clock3 size={16} />
            {time(e.closing)}
            <ArrowUpRight className="go" size={18} />
          </div>
        </a>
      ))}
    </div>
  )
}
function Clock() {
  const { clock } = useFestival()
  return (
    clock && (
      <div className="clock">
        <Clock3 size={18} />
        <span>Festival time</span>
        <b>{time(clock)}</b>
      </div>
    )
  )
}
function Home() {
  const { published, clock, title, first, me } = useFestival()
  const words = (title || 'University Technology Festival').split(' ')
  const last = words.pop()
  const deadlines = published
    .filter((e) => e.closing > clock)
    .sort(byClosing)
    .slice(0, 3)
  return (
    <>
      <section className="hero">
        <div className="wrap stage">
          <div className="intro">
            <h1 className="sr">Home</h1>
            <div className="eyebrow">
              <span className="profile">Profile P02</span>
              {first && (
                <>
                  <CalendarDays size={17} />
                  {dates(first)}
                </>
              )}
            </div>
            <h2>
              {words.join(' ')} <em>{last}</em>
            </h2>
            <Clock />
            <div className="heroActions">
              <a className="btn mint" href="/events">
                Browse Events <ArrowRight size={19} />
              </a>
              <span>
                <b>{published.length}</b> published events
              </span>
            </div>
            {me?.role === 'Judge' && (
              <p>
                Signed in as {me.name} · Judge · {me.email}
              </p>
            )}
          </div>
          <Artwork />
        </div>
      </section>
      <section className="wrap deadlines">
        <div className="row sectionTitle">
          <h2>Registration deadlines</h2>
          <a className="link" href="/events">
            View all events <ArrowRight size={17} />
          </a>
        </div>
        <Cards list={deadlines} compact />
      </section>
    </>
  )
}

function Page({ title, children, dashboard = false, narrow = false }) {
  return (
    <section className={'wrap page ' + (narrow ? 'narrow' : '')}>
      <div className="row heading">
        <h1>{title}</h1>
        {dashboard && <Clock />}
      </div>
      {children}
    </section>
  )
}
function Field({ label, values, children, ...attrs }) {
  return (
    <label>
      {label}
      {values ? (
        <select {...attrs}>
          {values.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      ) : (
        children || <input required {...attrs} />
      )}
    </label>
  )
}
function Find({ label, value, onChange }) {
  return (
    <label className="find">
      <span className="sr">{label}</span>
      <Search size={18} />
      <input type="search" value={value} placeholder={label} onChange={(e) => onChange(e.target.value)} />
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
    <Page title="Events">
      <div className="tools">
        <Find label="Search by title" value={q} onChange={(v) => change('q', v)} />
        <select aria-label="Format" value={format} onChange={(e) => change('format', e.target.value)}>
          <option value="">All formats</option>
          {formats.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <select aria-label="State" value={state} onChange={(e) => change('state', e.target.value)}>
          <option value="">All states</option>
          {states.slice(0, 3).map((v) => (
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
      <p className="count" aria-live="polite">
        {list.length} {list.length === 1 ? 'result' : 'results'}
      </p>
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
  const { events } = useFestival()
  const e = events.find((item) => detail(item) === path)
  return (
    <Page title="Event Details" narrow>
      {!e ? (
        <Notice error="Event unavailable or you do not have access." />
      ) : (
        <article className="panel details">
          <div className="row">
            <EventIcon event={e} />
            <Badge event={e} />
          </div>
          <div className="meta">
            {e.code} · {e.format}
          </div>
          <h2>{e.title}</h2>
          <p>{e.description}</p>
          <dl>
            {Object.entries({
              Organizer: e.organizer,
              Capacity: e.capacity + (e.format === 'Workshop' ? ' attendees' : ' teams'),
              'Entry Fee': money(e.fee),
              'Opening Time': time(e.opening),
              'Closing Time': time(e.closing),
            }).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </article>
      )}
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
          {save}
        </button>
        {cancel && (
          <button className="outline" type="button" onClick={cancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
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
    const { me } = await api('data')
    location.replace(Object.keys(nav[me.role])[0] || '/')
  }
  const form = (
    <Form submit={submit} save={mode} reset={admin} success={admin ? 'User created.' : ''}>
      {admin && <h2>Create User</h2>}
      {!login && <Field label="Name" name="name" autoComplete="name" />}
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={login ? 'current-password' : 'new-password'}
      />
      {mode === 'Register' && (
        <>
          <Field label="University" name="university" />
          <Field label="Academic Division" name="division" values={['A', 'B', 'C']} />
        </>
      )}
      {admin && <Field label="Role" name="role" values={['Organizer', 'Judge']} />}
      {!admin && (
        <a className="link" href={login ? '/register' : '/sign-in'}>
          {login ? 'Register' : 'Sign In'} <ArrowRight size={16} />
        </a>
      )}
    </Form>
  )
  return admin ? (
    form
  ) : (
    <Page title={mode} narrow>
      {form}
    </Page>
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
        <Field label="Name" name="name" defaultValue={me.name} />
        <Field label="Email" value={me.email} disabled />
        <Field label="University" name="university" defaultValue={me.university} />
        <Field label="Academic Division" value={me.division} disabled />
      </Form>
    </Page>
  )
}
function Participant() {
  const { me, published } = useFestival()
  return (
    <Page title="Participant Dashboard" dashboard>
      <div className="panel row personal">
        <div>
          <h2>{me.name}</h2>
          <p>
            {me.email} · {me.university} · Division {me.division}
          </p>
        </div>
        <a href="/profile" className="link">
          My Profile <ArrowRight size={17} />
        </a>
      </div>
      <h2 className="sectionTitle">Open events</h2>
      <Cards list={published.filter((e) => e.state === 'Open').sort(byClosing)} />
    </Page>
  )
}

function Totals({ labels, list, field }) {
  return (
    <div className="totals">
      {labels.map((label) => (
        <div className="panel" key={label}>
          {label}
          <b>{list.filter((x) => x[field] === label).length}</b>
        </div>
      ))}
    </div>
  )
}
function Organizer() {
  const { events } = useFestival()
  return (
    <Page title="Organizer Dashboard" dashboard>
      <div className="row sectionTitle">
        <h2>My events</h2>
        <a className="link" href="/manage-events">
          Manage Events <ArrowRight size={17} />
        </a>
      </div>
      <Totals list={events.filter((e) => e.own)} labels={states} field="state" />
    </Page>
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
      <h2>{e ? 'Edit ' + e.code : 'Create Event'}</h2>
      <div className="two">
        <Field label="Event Code" name="code" disabled={!!e} defaultValue={e?.code} />
        <Field label="Title" name="title" defaultValue={e?.title} />
      </div>
      <Field label="Description">
        <textarea required rows="3" name="description" defaultValue={e?.description} />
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
        />
        <Field
          label="Entry Fee"
          name="fee"
          type="number"
          min="0"
          max="4000"
          disabled={fixed}
          defaultValue={e?.fee}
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
  const { events, reload, clock } = useFestival()
  const [q, search] = useState('')
  const [editing, edit] = useState(null)
  const [error, fail] = useState(null)
  const owned = events.filter((e) => e.own && (includes(e.title, q) || includes(e.code, q)))
  function show(e) {
    fail(null)
    edit(e)
    window.scrollTo(0, 0)
  }
  async function publish(e) {
    fail(null)
    try {
      await api('events/' + e.code + '/' + (e.published ? 'unpublish' : 'publish'), {})
      await reload()
    } catch (err) {
      fail({ code: e.code, message: err.message })
    }
  }
  return (
    <Page title="Manage Events">
      {editing !== null ? (
        <EventForm
          event={editing}
          close={() => {
            edit(null)
            search('')
          }}
        />
      ) : (
        <>
          <div className="tools">
            <Find label="Search by title or code" value={q} onChange={search} />
            <button className="btn" onClick={() => show(false)}>
              <Plus size={17} />
              Create Event
            </button>
          </div>
          {!owned.length && <div className="empty">No matching events.</div>}
          {owned.map((e) => (
            <div className="panel record" key={e.code}>
              <div className="row">
                <div>
                  <div className="meta">
                    {e.code} · {e.format}
                  </div>
                  <a className="recordTitle" href={detail(e)}>
                    {e.title}
                  </a>
                </div>
                <Badge event={e} />
                <div className="buttons">
                  <button className="outline" onClick={() => show(e)}>
                    <Pencil size={15} />
                    Edit
                  </button>
                  {clock < e.opening && (
                    <button className="btn small" onClick={() => publish(e)}>
                      {e.published ? 'Unpublish' : 'Publish'}
                    </button>
                  )}
                </div>
              </div>
              {error?.code === e.code && <Notice error={error.message} />}
              {!e.published && clock >= e.opening && (
                <small>Reschedule before publishing. The opening time has passed.</small>
              )}
            </div>
          ))}
        </>
      )}
    </Page>
  )
}

function Admin() {
  const { clock, first, title, locked, events, users, reload } = useFestival()
  const drafts = events.filter((e) => !e.published)
  return (
    <Page title="Admin Dashboard" dashboard>
      <div className="two">
        <Form
          save="Save"
          success="Festival saved."
          submit={async (data) => {
            await api('festival', { ...data, first: data.first || first }, 'PUT')
            await reload()
          }}
        >
          <h2>Festival</h2>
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
            <h2>Festival clock</h2>
            <Field label="Festival Clock" name="clock" type="datetime-local" defaultValue={clock} />
            <small>Select a later date and time in PKT. This cannot be reversed.</small>
          </Form>
        )}
      </div>
      <h2 className="sectionTitle">Events by state</h2>
      <Totals labels={states} list={events} field="state" />
      {drafts.length > 0 && (
        <div className="panel">
          <h3>Drafts</h3>
          {drafts.map((e) => (
            <a href={detail(e)} className="userRow" key={e.code}>
              {e.code} · {e.title}
              <span>{e.organizer} ↗</span>
            </a>
          ))}
        </div>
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
                <div>
                  {u.name}
                  <small>{u.email}</small>
                </div>
                <span>{u.role}</span>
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
  const { me } = useFestival()
  if (path === '/sign-in' || path === '/register')
    return <Account mode={path === '/register' ? 'Register' : 'Sign In'} />
  if (path.startsWith('/events/')) return <Details />
  const View = pages[path]
  if (!View)
    return (
      <Page title="Page not found">
        <a className="link" href="/">
          Home
        </a>
      </Page>
    )
  if (!['/', '/events'].includes(path) && !nav[me?.role]?.[path])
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
    </Context.Provider>
  )
}
createRoot(document.getElementById('root')).render(<App />)
