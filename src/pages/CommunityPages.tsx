import { useCallback, useEffect, useState, type FormEvent } from 'react'
import axios from 'axios'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { communityApi, type Community } from '../community/communityApi'
import { communityManagementApi } from '../community/communityManagementApi'
import { activityApi, type ActivityItem } from '../community/activityApi'
import { ModulesSection } from './LearningPages'
import { CommunityManagementPanel } from './CommunityManagementPanel'

function errorText(error: unknown) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data
    if (typeof data === 'object' && data !== null) {
      if ('detail' in data && typeof data.detail === 'string') return data.detail
      if ('title' in data && typeof data.title === 'string') return data.title
    }
  }
  return 'Something went wrong.'
}

function CommunityCard({ community }: { community: Community }) {
  const [busy, setBusy] = useState(false)
  const [joined, setJoined] = useState(Boolean(community.myRole))

  async function join() {
    setBusy(true)
    try {
      await communityApi.join(community.slug)
      setJoined(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="overflow-hidden rounded-2xl border border-[#e3e8e1] bg-white">
      <div className="relative h-24 bg-gradient-to-br from-[#dfeadc] via-[#edf2e7] to-[#eadfc9]">
        {community.imageUrl && <img src={community.imageUrl} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />}
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <Link to={`/communities/${community.slug}`} className="text-lg font-semibold text-[#29483d] hover:text-[#214e43]">
            {community.name}
          </Link>
          <span className="rounded-full bg-[#edf3ec] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#648070]">
            {community.myRole || community.visibility}
          </span>
        </div>
        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-[#7c8981]">
          {community.description || 'A community for learners to share and discuss useful resources.'}
        </p>
        <div className="mt-5 flex items-center justify-between">
          <span className="text-xs font-medium text-[#8a968f]">{community.memberCount} members</span>
          {joined ? (
            <Link to={`/communities/${community.slug}`} className="rounded-lg border border-[#dce5db] px-3 py-1.5 text-xs font-semibold text-[#4e675a]">
              View
            </Link>
          ) : (
            <button
              type="button"
              disabled={busy || community.visibility === 'PRIVATE'}
              onClick={() => void join()}
              className="rounded-lg bg-[#214e43] px-3 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {community.visibility === 'PRIVATE' ? 'Private' : busy ? 'Joining...' : 'Join'}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

export function HomePage() {
  const { auth } = useAuth()
  const [dashboard, setDashboard] = useState<Awaited<ReturnType<typeof activityApi.dashboard>> | null>(null)
  const [communities, setCommunities] = useState<Community[]>([])

  useEffect(() => {
    let active = true

    activityApi.dashboard()
      .then((data) => { if (active) setDashboard(data) })
      .catch(() => { if (active) setDashboard(null) })

    communityApi.mine()
      .then((mine) => { if (active) setCommunities(mine) })
      .catch(() => { if (active) setCommunities([]) })

    return () => { active = false }
  }, [])

  return (
    <div>
      <section className="rounded-3xl bg-[#eaf0e5] px-7 py-8 sm:px-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#718578]">Welcome back</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#203e34]">
          Hello, {auth?.user.fullName || auth?.user.username}
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-[#6e7e74]">Continue learning with your communities or discover something new.</p>
        <Link to="/communities" className="mt-5 inline-block rounded-xl bg-[#214e43] px-4 py-2.5 text-sm font-semibold text-white">Explore communities</Link>
      </section>

      <section className="mt-8">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#8a978f]">Your learning circles</p>
            <h2 className="mt-1 text-xl font-semibold text-[#2b463b]">My communities</h2>
          </div>
          <Link to="/communities/me" className="text-sm font-semibold text-[#52745f]">View all</Link>
        </div>
        {communities.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#dbe3da] bg-white p-8 text-center text-sm text-[#859087]">
            You haven’t joined a community yet.
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {communities.slice(0, 3).map((community) => <CommunityCard key={community.id} community={community} />)}
          </div>
        )}
      </section>
      {dashboard && <>
        <section className="mt-8 grid gap-6 lg:grid-cols-2">
          <div>
            <div className="flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.15em] text-[#8a978f]">Keep exploring</p><h2 className="mt-1 text-xl font-semibold text-[#2b463b]">Recommended communities</h2></div><Link to="/communities" className="text-sm font-semibold text-[#52745f]">Explore all</Link></div>
            <div className="mt-4 space-y-3">
              {dashboard.recommendedCommunities.slice(0, 3).map((community) => <CommunityCard key={community.id} community={community} />)}
              {dashboard.recommendedCommunities.length === 0 && <p className="rounded-xl bg-white p-4 text-sm text-[#849087]">You are part of every available public community.</p>}
            </div>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-[#2b463b]">Recent community activity</h2>
            <div className="mt-4 space-y-3 rounded-2xl border border-[#e4e9e2] bg-white p-5">
              {dashboard.recentActivity.length === 0 ? <p className="text-sm text-[#849087]">Activity from your communities will show here.</p> : dashboard.recentActivity.slice(0, 8).map((item) => <div key={item.id} className="border-b border-[#edf0eb] pb-3 last:border-0 last:pb-0"><Link to={`/communities/${item.communitySlug}`} className="text-sm text-[#52685b]"><strong>{item.actorUsername}</strong> {item.eventType.toLowerCase().replaceAll('_', ' ')}</Link><p className="mt-1 text-xs text-[#9aa49d]">{item.communityName} | {new Date(item.createdAt).toLocaleString()}</p></div>)}
            </div>
          </div>
        </section>
        <section className="mt-8 grid gap-6 lg:grid-cols-2">
          {[
            { title: 'Recently shared', list: dashboard.recentResources },
            { title: 'Popular resources', list: dashboard.popularResources },
          ].map((group) => <div key={group.title}><h2 className="text-xl font-semibold text-[#2b463b]">{group.title}</h2><div className="mt-4 space-y-3">{group.list.slice(0, 5).map((resource) => <Link key={resource.id} to={`/communities/${resource.communitySlug}`} className="block rounded-xl border border-[#e4e9e2] bg-white p-4 hover:border-[#bdcfc0]"><p className="font-semibold text-[#304a3f]">{resource.title}</p><p className="mt-1 text-xs text-[#849087]">{resource.communityName} | {resource.resourceType} | Score {resource.score}</p></Link>)}{group.list.length === 0 && <p className="mt-3 rounded-xl bg-white p-4 text-sm text-[#849087]">No resources yet.</p>}</div></div>)}
        </section>
      </>}
    </div>
  )
}

export function ExplorePage() {
  const [communities, setCommunities] = useState<Community[]>([])
  const [search, setSearch] = useState('')

  async function load(value = '') {
    try { setCommunities(await communityApi.browse(value)) } catch { setCommunities([]) }
  }

  useEffect(() => {
    let active = true
    communityApi.browse()
      .then((result) => { if (active) setCommunities(result) })
      .catch(() => { if (active) setCommunities([]) })
    return () => { active = false }
  }, [])

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#8a978f]">Discover</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#203e34]">Explore communities</h1>
        </div>
        <div className="flex gap-2">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') void load(search) }}
            placeholder="Search communities"
            className="h-11 w-full rounded-xl border border-[#dfe5de] bg-white px-3.5 text-sm outline-none focus:border-[#527c63] sm:w-64"
          />
          <button type="button" onClick={() => void load(search)} className="rounded-xl border border-[#dfe5de] bg-white px-4 text-sm font-semibold">Search</button>
        </div>
      </div>
      <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {communities.map((community) => <CommunityCard key={community.id} community={community} />)}
      </div>
      {communities.length === 0 && <p className="mt-8 rounded-2xl border border-dashed border-[#dde4dc] bg-white p-8 text-center text-sm text-[#87928b]">No public communities found.</p>}
    </div>
  )
}

export function MyCommunitiesPage() {
  const [communities, setCommunities] = useState<Community[]>([])
  const [privateSlug, setPrivateSlug] = useState('')
  const [requestMessage, setRequestMessage] = useState('')
  const [requestError, setRequestError] = useState('')
  const [requestBusy, setRequestBusy] = useState(false)
  useEffect(() => { void communityApi.mine().then(setCommunities).catch(() => setCommunities([])) }, [])

  async function requestPrivateAccess(event: FormEvent) {
    event.preventDefault()
    setRequestBusy(true)
    setRequestMessage('')
    setRequestError('')
    try {
      const result = await communityManagementApi.requestJoin(privateSlug.trim())
      setRequestMessage(result.message)
      setPrivateSlug('')
    } catch (requestFailure) { setRequestError(errorText(requestFailure)) } finally { setRequestBusy(false) }
  }

  return (
    <div>
      <div className="flex items-end justify-between">
        <div><p className="text-xs font-bold uppercase tracking-[0.15em] text-[#8a978f]">Memberships</p><h1 className="mt-1 text-3xl font-semibold text-[#203e34]">My communities</h1></div>
        <Link to="/communities/new" className="rounded-xl bg-[#214e43] px-4 py-2.5 text-sm font-semibold text-white">Create community</Link>
      </div>
      <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {communities.map((community) => <CommunityCard key={community.id} community={community} />)}
      </div>
      {communities.length === 0 && <p className="mt-8 rounded-2xl border border-dashed border-[#dde4dc] bg-white p-8 text-center text-sm text-[#87928b]">Join or create a community to get started.</p>}
      <form onSubmit={(event) => void requestPrivateAccess(event)} className="mt-8 rounded-2xl border border-[#e4e9e2] bg-white p-5 sm:p-6">
        <h2 className="font-semibold text-[#304a3f]">Request access to a private community</h2>
        <p className="mt-1 text-sm text-[#849087]">Enter its slug from the community owner. Private community details stay hidden until you are approved.</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input required maxLength={120} value={privateSlug} onChange={(event) => setPrivateSlug(event.target.value)} placeholder="community-slug" className="h-11 min-w-0 flex-1 rounded-xl border border-[#dfe5de] px-3 text-sm" />
          <button disabled={requestBusy} className="h-11 rounded-xl bg-[#214e43] px-4 text-sm font-semibold text-white disabled:opacity-60">{requestBusy ? 'Sending...' : 'Request access'}</button>
        </div>
        {requestMessage && <p role="status" className="mt-3 text-sm text-[#426951]">{requestMessage}</p>}
        {requestError && <p role="alert" className="mt-3 text-sm text-[#a1453e]">{requestError}</p>}
      </form>
    </div>
  )
}

export function CreateCommunityPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true); setError('')
    try {
      const community = await communityApi.create({ name, description, imageUrl, visibility })
      navigate(`/communities/${community.slug}`)
    } catch (submitError) { setError(errorText(submitError)) } finally { setBusy(false) }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#8a978f]">New community</p>
      <h1 className="mt-1 text-3xl font-semibold text-[#203e34]">Create a learning community</h1>
      <form onSubmit={(event) => void submit(event)} className="mt-7 rounded-3xl border border-[#e3e8e1] bg-white p-6 sm:p-8">
        <label className="block text-sm font-semibold text-[#40574d]">Community name
          <input required minLength={3} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#dfe5de] px-3.5 font-normal outline-none focus:border-[#527c63]" placeholder="e.g. Java Learning" />
        </label>
        <label className="mt-5 block text-sm font-semibold text-[#40574d]">Description
          <textarea maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-2 min-h-28 w-full resize-y rounded-xl border border-[#dfe5de] px-3.5 py-3 font-normal outline-none focus:border-[#527c63]" placeholder="What will members learn here?" />
        </label>
        <label className="mt-5 block text-sm font-semibold text-[#40574d]">Cover image URL
          <input type="url" maxLength={2048} value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#dfe5de] px-3.5 font-normal outline-none focus:border-[#527c63]" placeholder="https://..." />
        </label>
        <fieldset className="mt-5"><legend className="text-sm font-semibold text-[#40574d]">Visibility</legend>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {(['PUBLIC', 'PRIVATE'] as const).map((option) => (
              <label key={option} className={`cursor-pointer rounded-xl border p-4 ${visibility === option ? 'border-[#527c63] bg-[#edf3ec]' : 'border-[#dfe5de]'}`}>
                <input type="radio" name="visibility" value={option} checked={visibility === option} onChange={() => setVisibility(option)} className="mr-2 accent-[#315e49]" />
                <span className="text-sm font-semibold">{option === 'PUBLIC' ? 'Public' : 'Private'}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {error && <p role="alert" className="mt-5 rounded-xl bg-[#fff4f2] px-3 py-2.5 text-sm text-[#a1453e]">{error}</p>}
        <button type="submit" disabled={busy} className="mt-6 h-12 w-full rounded-xl bg-[#214e43] text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Creating...' : 'Create community'}</button>
      </form>
    </div>
  )
}

export function CommunityDetailPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [community, setCommunity] = useState<Community | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC')
  const [requestMessage, setRequestMessage] = useState('')
  const [requestBusy, setRequestBusy] = useState(false)

  const load = useCallback(async () => {
    if (!slug) return
    try {
      setCommunity(await communityApi.get(slug))
      setError('')
    } catch (loadError) {
      setError(errorText(loadError))
    }
  }, [slug])

  useEffect(() => {
    if (!slug) return
    let active = true
    communityApi.get(slug)
      .then((result) => {
        if (active) {
          setCommunity(result)
          setError('')
          document.title = `${result.name} | Community Learning`
        }
      })
      .catch((loadError: unknown) => {
        if (active) setError(errorText(loadError))
      })
    return () => { active = false }
  }, [slug])

  function startEditing() {
    if (!community) return
    setName(community.name)
    setDescription(community.description ?? '')
    setImageUrl(community.imageUrl ?? '')
    setVisibility(community.visibility)
    setEditing(true)
    setError('')
  }

  async function saveChanges(event: FormEvent) {
    event.preventDefault()
    if (!slug) return
    setBusy(true)
    setError('')
    try {
      const updated = await communityApi.update(slug, { name, description, imageUrl, visibility })
      setCommunity(updated)
      setEditing(false)
      if (updated.slug !== slug) navigate(`/communities/${updated.slug}`, { replace: true })
    } catch (saveError) {
      setError(errorText(saveError))
    } finally {
      setBusy(false)
    }
  }

  async function deleteCommunity() {
    if (!slug || !community) return
    const confirmed = window.confirm(
      `Delete "${community.name}"? This permanently removes the community and all its memberships.`,
    )
    if (!confirmed) return

    setBusy(true)
    setError('')
    try {
      await communityApi.delete(slug)
      navigate('/communities/me', { replace: true })
    } catch (deleteError) {
      setError(errorText(deleteError))
      setBusy(false)
    }
  }

  async function joinOrLeave() {
    if (!slug) return
    setBusy(true)
    try {
      if (community?.myRole) await communityApi.leave(slug)
      else await communityApi.join(slug)
      await load()
    } catch (actionError) { setError(errorText(actionError)) } finally { setBusy(false) }
  }

  async function requestPrivateAccess() {
    if (!slug) return
    setRequestBusy(true)
    setError('')
    try {
      const result = await communityManagementApi.requestJoin(slug)
      setRequestMessage(result.message)
    } catch (requestError) { setError(errorText(requestError)) } finally { setRequestBusy(false) }
  }

  if (!community) {
    if (error) return (
      <div className="rounded-2xl border border-[#e4e9e2] bg-white p-6">
        <p className="text-sm text-[#849087]">{error}</p>
        <button type="button" disabled={requestBusy} onClick={() => void requestPrivateAccess()} className="mt-4 rounded-xl border border-[#dce5db] px-4 py-2 text-sm font-semibold text-[#456151] disabled:opacity-60">
          {requestBusy ? 'Sending...' : 'Request private community access'}
        </button>
        {requestMessage && <p role="status" className="mt-3 text-sm text-[#426951]">{requestMessage}</p>}
      </div>
    )
    return <p className="text-sm text-[#87928b]">Loading community...</p>
  }

  const isOwner = community.myRole === 'OWNER'
  return (
    <div>
      <div className="relative h-44 overflow-hidden rounded-3xl bg-gradient-to-br from-[#dfeadc] via-[#edf2e7] to-[#eadfc9] sm:h-52">
        {community.imageUrl && <img src={community.imageUrl} alt="" className="absolute inset-0 size-full object-cover" />}
      </div>
      <div className="relative -mt-10 mx-0 min-w-0 rounded-3xl border border-[#e4e9e2] bg-white p-5 sm:-mt-12 sm:mx-5 sm:p-8">
        {error && <p role="alert" className="mb-4 rounded-xl border border-[#efd1cb] bg-[#fff8f6] p-3 text-sm text-[#9b4b42]">{error}</p>}
        <div className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#8a978f]">Community</p>
            <h1 className="mt-1 break-words text-2xl font-semibold text-[#203e34] sm:text-3xl">{community.name}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#77847c]">{community.description || 'No description yet.'}</p>
          </div>
          {!isOwner && community.myRole !== null && community.myRole !== undefined && (
            <button type="button" disabled={busy} onClick={() => void joinOrLeave()} className="h-11 self-start rounded-xl border border-[#dce5db] px-4 text-sm font-semibold text-[#456151] disabled:opacity-60">
              {busy ? 'Leaving...' : 'Leave community'}
            </button>
          )}
          {community.visibility === 'PUBLIC' && !isOwner && !community.myRole && (
            <button type="button" disabled={busy} onClick={() => void joinOrLeave()} className="h-11 self-start rounded-xl border border-[#dce5db] px-4 text-sm font-semibold text-[#456151] disabled:opacity-60">
              {busy ? 'Joining...' : 'Join community'}
            </button>
          )}
          {isOwner && (
            <div className="flex shrink-0 flex-wrap gap-2 self-start">
              <button type="button" disabled={busy} onClick={startEditing} className="h-11 rounded-xl border border-[#dce5db] px-4 text-sm font-semibold text-[#456151] disabled:opacity-60">
                Edit
              </button>
              <button type="button" disabled={busy} onClick={() => void deleteCommunity()} className="h-11 rounded-xl border border-[#efd1cb] px-4 text-sm font-semibold text-[#a1453e] disabled:opacity-60">
                Delete
              </button>
            </div>
          )}
        </div>
        <div className="mt-6 flex gap-6 border-t border-[#edf0eb] pt-5 text-sm text-[#7e8b83]"><span>{community.memberCount} members</span><span>{community.visibility}</span></div>
      </div>
      {editing && (
        <form onSubmit={(event) => void saveChanges(event)} className="mx-5 mt-5 rounded-2xl border border-[#e4e9e2] bg-white p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#304a3f]">Edit community</h2>
            <button type="button" onClick={() => setEditing(false)} className="text-sm font-semibold text-[#78857d]">Cancel</button>
          </div>
          <label className="mt-5 block text-sm font-semibold text-[#40574d]">Community name
            <input required minLength={3} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#dfe5de] px-3.5 font-normal outline-none focus:border-[#527c63]" />
          </label>
          <label className="mt-4 block text-sm font-semibold text-[#40574d]">Description
            <textarea maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-2 min-h-28 w-full rounded-xl border border-[#dfe5de] px-3.5 py-3 font-normal outline-none focus:border-[#527c63]" />
          </label>
          <label className="mt-4 block text-sm font-semibold text-[#40574d]">Cover image URL
            <input type="url" maxLength={2048} value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#dfe5de] px-3.5 font-normal outline-none focus:border-[#527c63]" />
          </label>
          <fieldset className="mt-4">
            <legend className="text-sm font-semibold text-[#40574d]">Visibility</legend>
            <div className="mt-2 flex gap-5">
              {(['PUBLIC', 'PRIVATE'] as const).map((option) => (
                <label key={option} className="flex items-center gap-2 text-sm text-[#40574d]">
                  <input type="radio" name="edit-visibility" value={option} checked={visibility === option} onChange={() => setVisibility(option)} className="accent-[#315e49]" />
                  {option === 'PUBLIC' ? 'Public' : 'Private'}
                </label>
              ))}
            </div>
          </fieldset>
          {error && <p role="alert" className="mt-4 text-sm text-[#a1453e]">{error}</p>}
          <button type="submit" disabled={busy} className="mt-5 h-11 rounded-xl bg-[#214e43] px-5 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? 'Saving...' : 'Save changes'}
          </button>
        </form>
      )}
      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          <ModulesSection communitySlug={community.slug} canContribute={Boolean(community.myRole)} />
          {community.myRole && <CommunityActivity communitySlug={community.slug} />}
        </div>
        <aside className="rounded-2xl border border-[#e4e9e2] bg-white p-6"><h2 className="font-semibold text-[#304a3f]">Members</h2><p className="mt-3 text-sm text-[#849087]">{community.memberCount} members</p></aside>
      </div>
      {community.myRole && <div className="mt-5"><CommunityManagementPanel slug={community.slug} role={community.myRole} /></div>}
    </div>
  )
}

function CommunityActivity({ communitySlug }: { communitySlug: string }) {
  const [events, setEvents] = useState<ActivityItem[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    activityApi.community(communitySlug)
      .then((result) => { if (active) setEvents(result) })
      .catch((loadError: unknown) => { if (active) setError(errorText(loadError)) })
    return () => { active = false }
  }, [communitySlug])

  return (
    <section className="rounded-2xl border border-[#e4e9e2] bg-white p-5 sm:p-6">
      <h2 className="font-semibold text-[#304a3f]">Recent activity</h2>
      {error && <p className="mt-3 text-xs text-[#849087]">{error}</p>}
      {!error && events.length === 0 && <p className="mt-3 text-sm text-[#849087]">No activity yet.</p>}
      <div className="mt-3 space-y-3">
        {events.slice(0, 8).map((event) => <div key={event.id} className="flex items-start gap-3 text-sm">
          <span className="mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-[#edf3ec] text-xs text-[#52745f]">•</span>
          <div><p className="text-[#52685b]"><strong>{event.actorUsername}</strong> {event.eventType.toLowerCase().replaceAll('_', ' ')}</p><time className="text-xs text-[#9aa49d]">{new Date(event.createdAt).toLocaleString()}</time></div>
        </div>)}
      </div>
    </section>
  )
}
