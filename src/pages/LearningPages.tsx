import { useCallback, useEffect, useState, type FormEvent } from 'react'
import axios from 'axios'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { api } from '../api/authApi'
import { learningApi, type LearningComment, type LearningModule, type LearningResource, type ResourceCategoryCount } from '../community/learningApi'

function errorText(error: unknown) {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data
    if (typeof body === 'object' && body !== null && 'detail' in body && typeof body.detail === 'string') return body.detail
    if (!error.response) return 'Cannot reach the server.'
  }
  return 'Something went wrong. Please try again.'
}

function resourceTypeLabel(type: LearningResource['resourceType']) {
  switch (type) {
    case 'VIDEO': return 'Video'
    case 'BLOG': return 'Blog'
    case 'DOCUMENTATION': return 'Documentation'
    case 'PDF': return 'PDF'
  }
}

export function ModulesSection({ communitySlug, canContribute }: { communitySlug: string; canContribute: boolean }) {
  const [modules, setModules] = useState<LearningModule[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try { setModules(await learningApi.modules(communitySlug)) }
    catch (loadError) { setError(errorText(loadError)) }
  }, [communitySlug])

  useEffect(() => {
    let active = true
    learningApi.modules(communitySlug)
      .then((result) => { if (active) setModules(result) })
      .catch((loadError: unknown) => { if (active) setError(errorText(loadError)) })
    return () => { active = false }
  }, [communitySlug])

  async function create(event: FormEvent) {
    event.preventDefault()
    setCreating(true)
    setError('')
    try {
      await learningApi.createModule(communitySlug, title.trim(), description.trim())
      setTitle('')
      setDescription('')
      await load()
    } catch (createError) { setError(errorText(createError)) } finally { setCreating(false) }
  }

  async function moveModule(index: number, delta: number) {
    const target = index + delta
    if (target < 0 || target >= modules.length) return
    const ordered = [...modules]
    ;[ordered[index], ordered[target]] = [ordered[target], ordered[index]]
    setModules(ordered)
    try { await learningApi.reorderModules(communitySlug, ordered.map((module) => module.id)) }
    catch (moveError) { setError(errorText(moveError)); await load() }
  }

  return (
    <section className="min-w-0 rounded-2xl border border-[#e4e9e2] bg-white p-5 sm:p-6">
      <div>
        <h2 className="font-semibold text-[#304a3f]">Learning modules</h2>
        <p className="mt-1 text-sm text-[#849087]">Resources live directly inside each module.</p>
      </div>
      {modules.length === 0 && <p className="mt-5 rounded-xl bg-[#f7f8f5] p-4 text-sm text-[#849087]">No modules yet. Add the first topic to get started.</p>}
      <div className="mt-4 space-y-3">
        {modules.map((module, index) => (
          <div key={module.id} className="flex min-w-0 items-center gap-2 rounded-xl border border-[#e7ece6] p-3 transition hover:border-[#bdcfc0] hover:bg-[#fbfcfa]">
            <Link to={`/modules/${module.id}`} className="flex min-w-0 flex-1 items-center justify-between gap-3 p-1">
              <div className="min-w-0">
                <p className="truncate font-semibold text-[#304a3f]">{module.title}</p>
                <p className="mt-1 line-clamp-1 text-sm text-[#849087]">{module.description || 'No description'}</p>
              </div>
              <span className="shrink-0 text-xs text-[#8a968f]">{module.resourceCount} resources</span>
            </Link>
            {canContribute && <div className="flex shrink-0 flex-col gap-1">
              <button type="button" aria-label="Move module up" disabled={index === 0} onClick={() => void moveModule(index, -1)} className="size-7 rounded-lg border text-xs disabled:opacity-30">↑</button>
              <button type="button" aria-label="Move module down" disabled={index === modules.length - 1} onClick={() => void moveModule(index, 1)} className="size-7 rounded-lg border text-xs disabled:opacity-30">↓</button>
            </div>}
          </div>
        ))}
      </div>
      {canContribute && <form onSubmit={(event) => void create(event)} className="mt-5 grid gap-3 border-t border-[#edf0eb] pt-5">
        <input required minLength={2} maxLength={150} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="New module title" className="h-11 min-w-0 rounded-xl border border-[#dfe5de] px-3 text-sm outline-none focus:border-[#527c63]" />
        <textarea maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Short description (optional)" className="min-h-20 min-w-0 rounded-xl border border-[#dfe5de] px-3 py-2.5 text-sm outline-none focus:border-[#527c63]" />
        {error && <p role="alert" className="text-sm text-[#a1453e]">{error}</p>}
        <button disabled={creating} className="h-10 justify-self-start rounded-xl bg-[#214e43] px-4 text-sm font-semibold text-white disabled:opacity-60">
          {creating ? 'Adding...' : 'Add module'}
        </button>
      </form>}
    </section>
  )
}

export function ModulePage() {
  const { moduleId } = useParams()
  const navigate = useNavigate()
  const { auth } = useAuth()
  const [module, setModule] = useState<LearningModule | null>(null)
  const [categories, setCategories] = useState<ResourceCategoryCount[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [resourceType, setResourceType] = useState<'VIDEO' | 'BLOG' | 'DOCUMENTATION' | 'PDF'>('BLOG')
  const [resourceUrl, setResourceUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!moduleId) return
    try {
      const [details, resourceCategories] = await Promise.all([
        learningApi.getModule(moduleId),
        learningApi.resourceCategories(moduleId),
      ])
      setModule(details)
      setCategories(resourceCategories)
      setError('')
    } catch (loadError) { setError(errorText(loadError)) }
  }, [moduleId])

  useEffect(() => {
    if (!moduleId) return
    let active = true
    Promise.all([learningApi.getModule(moduleId), learningApi.resourceCategories(moduleId)])
      .then(([details, resourceCategories]) => {
        if (active) {
          setModule(details)
          setCategories(resourceCategories)
          setError('')
          document.title = `${details.title} | Community Learning`
        }
      })
      .catch((loadError: unknown) => { if (active) setError(errorText(loadError)) })
    return () => { active = false }
  }, [moduleId])

  async function createResource(event: FormEvent) {
    event.preventDefault()
    if (!moduleId) return
    setBusy(true)
    setError('')
    try {
      if (resourceType === 'PDF') {
        if (!file) throw new Error('Choose a PDF file first.')
        await learningApi.uploadPdf(moduleId, title.trim(), description.trim(), file)
      } else {
        await learningApi.createResource(moduleId, title.trim(), description.trim(), resourceType, resourceUrl.trim())
      }
      setTitle('')
      setDescription('')
      setResourceUrl('')
      setFile(null)
      await load()
    } catch (createError) { setError(errorText(createError)) } finally { setBusy(false) }
  }

  async function saveModule(event: FormEvent) {
    event.preventDefault()
    if (!moduleId) return
    setBusy(true)
    setError('')
    try {
      await learningApi.updateModule(moduleId, editTitle.trim(), editDescription.trim())
      setEditing(false)
      await load()
    } catch (saveError) { setError(errorText(saveError)) } finally { setBusy(false) }
  }

  async function deleteModule() {
    if (!moduleId || !module || !window.confirm(`Delete "${module.title}" and all its resources?`)) return
    setBusy(true)
    try {
      await learningApi.deleteModule(moduleId)
      navigate(`/communities/${module.communitySlug}`)
    } catch (deleteError) { setError(errorText(deleteError)); setBusy(false) }
  }

  if (!module) return <p className="rounded-xl bg-white p-5 text-sm text-[#849087]">{error || 'Loading module...'}</p>
  const canEdit = auth?.user.username === module.createdBy || module.myRole === 'OWNER' || module.myRole === 'MODERATOR'

  return (
    <div className="min-w-0">
      <Link to={`/communities/${module.communitySlug}`} className="text-sm font-semibold text-[#52745f]">← Community</Link>
      <section className="mt-4 min-w-0 rounded-3xl border border-[#e4e9e2] bg-white p-5 sm:p-8">
        {editing ? <form onSubmit={(event) => void saveModule(event)} className="space-y-3">
          <input required minLength={2} maxLength={150} value={editTitle} onChange={(event) => setEditTitle(event.target.value)} className="h-11 w-full rounded-xl border border-[#dfe5de] px-3" />
          <textarea maxLength={5000} value={editDescription} onChange={(event) => setEditDescription(event.target.value)} className="min-h-24 w-full rounded-xl border border-[#dfe5de] p-3" />
          <button disabled={busy} className="rounded-xl bg-[#214e43] px-4 py-2 text-sm font-semibold text-white">Save module</button>
          <button type="button" onClick={() => setEditing(false)} className="ml-2 rounded-xl border px-4 py-2 text-sm">Cancel</button>
        </form> : <div className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#8a978f]">Learning module</p>
            <h1 className="mt-1 break-words text-2xl font-semibold text-[#203e34] sm:text-3xl">{module.title}</h1>
            <p className="mt-2 text-sm text-[#78857d]">{module.description || 'No description yet.'}</p>
            <p className="mt-2 text-xs text-[#849087]">{module.resourceCount} resources</p>
          </div>
          {canEdit && <div className="flex shrink-0 items-center gap-2 self-start">
            <button type="button" onClick={() => { setEditTitle(module.title); setEditDescription(module.description ?? ''); setEditing(true) }} className="inline-flex h-10 min-h-10 items-center justify-center rounded-lg border border-[#dbe5dc] bg-white px-3.5 text-sm font-medium leading-none text-[#3d594d] transition-colors hover:bg-[#f4f7f3]">Edit</button>
            <button type="button" disabled={busy} onClick={() => void deleteModule()} className="inline-flex h-10 min-h-10 items-center justify-center rounded-lg border border-[#f0d7d2] bg-white px-3.5 text-sm font-medium leading-none text-[#a1453e] transition-colors hover:bg-[#fff7f5] disabled:opacity-50">Delete</button>
          </div>}
        </div>}
      </section>

      <section className="mt-6 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <h2 className="font-semibold text-[#304a3f]">Browse by resource type</h2>
          <p className="mt-1 text-sm text-[#849087]">Choose a collection to explore its resources.</p>
          <ResourceCategoryFolders moduleId={module.id} categories={categories} />
        </div>
        {Boolean(module.myRole) && <form onSubmit={(event) => void createResource(event)} className="h-fit min-w-0 rounded-2xl border border-[#e4e9e2] bg-white p-5">
          <h2 className="font-semibold text-[#304a3f]">Share a resource</h2>
          <input required minLength={2} maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Resource title" className="mt-4 h-11 w-full min-w-0 rounded-xl border border-[#dfe5de] px-3 text-sm" />
          <textarea maxLength={10000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What makes this useful? (optional)" className="mt-3 min-h-24 w-full min-w-0 rounded-xl border border-[#dfe5de] p-3 text-sm" />
          <label className="mt-3 block text-xs font-semibold text-[#63756a]">Resource type
            <select value={resourceType} onChange={(event) => setResourceType(event.target.value as typeof resourceType)} className="mt-1.5 h-10 w-full rounded-xl border border-[#dfe5de] px-3 text-sm font-normal">
              <option value="VIDEO">Video (YouTube)</option><option value="BLOG">Blog / article</option><option value="DOCUMENTATION">Documentation</option><option value="PDF">PDF file</option>
            </select>
          </label>
          {resourceType === 'PDF' ? <label className="mt-3 block text-xs font-semibold text-[#63756a]">PDF file (max 20 MB)
            <input required type="file" accept="application/pdf,.pdf" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="mt-1.5 block w-full min-w-0 text-xs" />
          </label> : <input required type="url" maxLength={2048} value={resourceUrl} onChange={(event) => setResourceUrl(event.target.value)} placeholder="https://..." className="mt-3 h-11 w-full min-w-0 rounded-xl border border-[#dfe5de] px-3 text-sm" />}
          {error && <p role="alert" className="mt-3 text-sm text-[#a1453e]">{error}</p>}
          <button disabled={busy} className="mt-4 h-10 w-full rounded-xl bg-[#214e43] text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Sharing...' : 'Share resource'}</button>
          <p className="mt-3 text-[11px] leading-5 text-[#8a968f]">Contributions are visible to community members immediately and may be moderated.</p>
        </form>}
      </section>
    </div>
  )
}

const categoryDetails: Record<ResourceCategoryCount['type'], { title: string; subtitle: string; icon: string }> = {
  VIDEO: { title: 'Videos', subtitle: 'YouTube lessons and talks', icon: '▶' },
  BLOG: { title: 'Blogs', subtitle: 'Articles and written guides', icon: 'Aa' },
  DOCUMENTATION: { title: 'Documentation', subtitle: 'Official references and manuals', icon: '▤' },
  PDF: { title: 'PDF files', subtitle: 'Downloadable learning material', icon: 'PDF' },
}

function ResourceCategoryFolders({ moduleId, categories }: { moduleId: string; categories: ResourceCategoryCount[] }) {
  return (
    <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
      {categories.map((category) => {
        const detail = categoryDetails[category.type]
        const enabled = category.count > 0
        const content = <div className={`flex min-w-0 items-center gap-4 rounded-2xl border p-4 transition ${enabled ? 'border-[#e2e9e1] bg-white hover:-translate-y-0.5 hover:border-[#afc6b3] hover:shadow-md' : 'border-[#e9ede8] bg-[#f7f8f6] opacity-55'}`}>
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#edf3ec] text-sm font-bold text-[#416653]">{detail.icon}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold text-[#304a3f]">{detail.title}</span>
            <span className="mt-1 block truncate text-xs text-[#87948b]">{detail.subtitle}</span>
          </span>
          <span className="shrink-0 rounded-full bg-[#f3f5f1] px-2.5 py-1 text-xs font-semibold text-[#62766a]">{category.count}</span>
        </div>
        return enabled
          ? <Link key={category.type} to={`/modules/${moduleId}/resources/${category.type.toLowerCase()}`} aria-label={`Open ${detail.title}, ${category.count} resources`}>{content}</Link>
          : <div key={category.type} aria-disabled="true" aria-label={`${detail.title}, empty`}>{content}</div>
      })}
    </div>
  )
}

export function ResourceCategoryPage() {
  const { moduleId, category: rawCategory } = useParams()
  const category = rawCategory?.toUpperCase() as ResourceCategoryCount['type'] | undefined
  const [module, setModule] = useState<LearningModule | null>(null)
  const [resources, setResources] = useState<LearningResource[]>([])
  const [sort, setSort] = useState('popular')
  const [error, setError] = useState('')

  async function refreshResources() {
    if (!moduleId || !category) return
    try {
      setResources(await learningApi.resources(moduleId, sort, category))
    } catch (loadError) {
      setError(errorText(loadError))
    }
  }

  useEffect(() => {
    if (!moduleId || !category) return
    let active = true
    Promise.all([
      learningApi.getModule(moduleId),
      learningApi.resources(moduleId, sort, category),
    ]).then(([details, items]) => {
      if (active) {
        setModule(details)
        setResources(items)
        setError('')
      }
    }).catch((loadError: unknown) => { if (active) setError(errorText(loadError)) })
    return () => { active = false }
  }, [moduleId, category, sort])

  if (!category || !categoryDetails[category]) {
    return <p className="rounded-xl border border-[#e4e9e2] bg-white p-5 text-sm text-[#849087]">Unknown resource category.</p>
  }
  if (!module) return <p className="rounded-xl border border-[#e4e9e2] bg-white p-5 text-sm text-[#849087]">{error || 'Loading resources...'}</p>

  const detail = categoryDetails[category]
  const videos = category === 'VIDEO'

  return (
    <div className="min-w-0">
      <Link to={`/modules/${module.id}`} className="text-sm font-semibold text-[#52745f]">← {module.title}</Link>
      <header className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#e7efe5] font-bold text-[#416653]">{detail.icon}</span>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#8a978f]">{module.title}</p>
            <h1 className="truncate text-2xl font-semibold text-[#203e34] sm:text-3xl">{detail.title}</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-[#849087]">{resources.length} resources</span>
          <label className="sr-only" htmlFor="resource-sort">Sort resources</label>
          <select id="resource-sort" value={sort} onChange={(event) => setSort(event.target.value)} className="h-10 rounded-xl border border-[#dfe5de] bg-white px-3 text-sm">
            <option value="popular">Most liked</option><option value="newest">Newest</option><option value="oldest">Oldest</option>
          </select>
        </div>
      </header>
      {error && <p role="alert" className="mt-4 rounded-xl bg-[#fff4f2] p-3 text-sm text-[#a1453e]">{error}</p>}
      {videos ? <div className="mt-6 grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {resources.map((resource) => <VideoCard key={resource.id} resource={resource} />)}
      </div> : <div className="mt-6 space-y-3">
        {resources.map((resource) => <ResourceCard key={resource.id} resource={resource} onChanged={() => void refreshResources()} />)}
      </div>}
      {resources.length === 0 && !error && <p className="mt-6 rounded-2xl border border-dashed border-[#dbe3da] bg-white p-8 text-center text-sm text-[#849087]">No {detail.title.toLowerCase()} have been shared in this module yet.</p>}
    </div>
  )
}

function youtubeVideoId(url: string) {
  try {
    const parsed = new URL(url)
    if (parsed.hostname === 'youtu.be') return parsed.pathname.split('/').filter(Boolean)[0] ?? null
    if (!['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(parsed.hostname)) return null
    if (parsed.pathname === '/watch') return parsed.searchParams.get('v')
    const match = parsed.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)
    return match?.[1] ?? null
  } catch {
    return null
  }
}

function VideoCard({ resource }: { resource: LearningResource }) {
  const videoId = youtubeVideoId(resource.resourceUrl)
  const thumbnail = videoId ? `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg` : null
  return (
    <Link to={`/resources/${resource.id}`} className="group min-w-0 overflow-hidden rounded-2xl border border-[#e3e8e1] bg-white transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative aspect-video overflow-hidden bg-[#e9eee7]">
        {thumbnail ? <img src={thumbnail} alt="" loading="lazy" className="size-full object-cover transition duration-300 group-hover:scale-[1.03]" /> : <div className="grid size-full place-items-center text-[#91a097]">Video preview unavailable</div>}
        <span className="absolute inset-0 grid place-items-center bg-black/0 transition group-hover:bg-black/15"><span className="grid size-12 place-items-center rounded-full bg-white/95 text-lg text-[#214e43] shadow">▶</span></span>
        <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-2 py-1 text-[11px] font-semibold text-white">▲ {resource.score}</span>
      </div>
      <div className="p-4">
        <h2 className="line-clamp-2 min-h-12 font-semibold leading-6 text-[#293f35] group-hover:text-[#315e49]">{resource.title}</h2>
        <p className="mt-2 text-xs text-[#87948b]">{resource.createdByUsername} · {resource.upvotes} likes</p>
      </div>
    </Link>
  )
}

export function VideoPage() {
  const { resourceId } = useParams()
  const [resource, setResource] = useState<LearningResource | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!resourceId) return
    let active = true
    learningApi.resource(resourceId)
      .then((result) => {
        if (active) {
          setResource(result)
          document.title = `${result.title} | Community Learning`
        }
      })
      .catch((loadError: unknown) => { if (active) setError(errorText(loadError)) })
    return () => { active = false }
  }, [resourceId])

  if (error) return <p role="alert" className="rounded-xl bg-white p-5 text-sm text-[#a1453e]">{error}</p>
  if (!resource) return <p className="rounded-xl bg-white p-5 text-sm text-[#849087]">Loading video...</p>

  const videoId = youtubeVideoId(resource.resourceUrl)
  if (!videoId) return <p className="rounded-xl bg-white p-5 text-sm text-[#849087]">This video URL cannot be embedded.</p>

  return (
    <div className="mx-auto min-w-0 max-w-5xl">
      <Link to={`/modules/${resource.moduleId}/resources/video`} className="text-sm font-semibold text-[#52745f]">← Videos</Link>
      <div className="mt-4 overflow-hidden rounded-2xl bg-black">
        <div className="aspect-video">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1`}
            title={resource.title}
            className="size-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      </div>
      <div className="mt-5 rounded-2xl border border-[#e4e9e2] bg-white p-5 sm:p-7">
        <h1 className="text-xl font-semibold text-[#293f35] sm:text-2xl">{resource.title}</h1>
        {resource.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#718078]">{resource.description}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-[#708077]"><span>{resource.upvotes} likes</span><span>Score {resource.score}</span><span>Shared by {resource.createdByUsername}</span></div>
        <div className="mt-5"><ResourceCard resource={resource} onChanged={() => {
          if (resourceId) void learningApi.resource(resourceId).then(setResource)
        }} /></div>
      </div>
    </div>
  )
}
function CommentThread({ comment, resourceId, onChanged, canComment }: { comment: LearningComment; resourceId: string; onChanged: () => void; canComment: boolean }) {
  const { auth } = useAuth()
  const [reply, setReply] = useState('')
  const [replying, setReplying] = useState(false)
  const isAuthor = auth?.user.id === comment.userId

  async function sendReply(event: FormEvent) {
    event.preventDefault()
    await learningApi.addComment(resourceId, reply, comment.id)
    setReply('')
    setReplying(false)
    onChanged()
  }

  return (
    <div className="border-l-2 border-[#e8eee6] pl-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#40574d]">{comment.fullName || comment.username}</p>
        {isAuthor && <div className="flex gap-2"><button type="button" onClick={() => { const content = window.prompt('Edit your comment', comment.content); if (content?.trim()) void learningApi.editComment(comment.id, content).then(onChanged) }} className="text-xs text-[#65806e]">Edit</button><button type="button" onClick={() => { if (window.confirm('Delete this comment and replies?')) void learningApi.deleteComment(comment.id).then(onChanged) }} className="text-xs text-[#a1453e]">Delete</button></div>}
      </div>
      <p className="mt-1 whitespace-pre-wrap text-sm text-[#6f7e75]">{comment.content}</p>
      {canComment && <button type="button" onClick={() => setReplying((value) => !value)} className="mt-1 text-xs font-semibold text-[#52745f]">Reply</button>}
      {replying && canComment && <form onSubmit={(event) => void sendReply(event)} className="mt-2 flex gap-2"><input required maxLength={5000} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Write a reply" className="h-9 min-w-0 flex-1 rounded-lg border px-2 text-xs" /><button className="rounded-lg bg-[#214e43] px-3 text-xs font-semibold text-white">Send</button></form>}
      {comment.replies.length > 0 && <div className="mt-3 space-y-3">{comment.replies.map((child) => <CommentThread key={child.id} comment={child} resourceId={resourceId} canComment={canComment} onChanged={onChanged} />)}</div>}
    </div>
  )
}

function ResourceCard({ resource, onChanged }: { resource: LearningResource; onChanged: () => void }) {
  const { auth } = useAuth()
  const [comments, setComments] = useState<LearningComment[]>([])
  const [comment, setComment] = useState('')
  const [showComments, setShowComments] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(resource.title)
  const [description, setDescription] = useState(resource.description ?? '')
  const [resourceUrl, setResourceUrl] = useState(resource.resourceType === 'PDF' ? '' : resource.resourceUrl)
  const owns = auth?.user.id === resource.createdBy
  const canModerate = resource.myRole === 'OWNER' || resource.myRole === 'MODERATOR'
  const canContribute = Boolean(resource.myRole)

  async function toggleComments() {
    if (!showComments) setComments(await learningApi.comments(resource.id))
    setShowComments((open) => !open)
  }

  async function castVote(vote: 1 | -1) {
    if (resource.myVote === vote) await learningApi.removeVote(resource.id)
    else await learningApi.vote(resource.id, vote)
    onChanged()
  }

  async function addComment(event: FormEvent) {
    event.preventDefault()
    await learningApi.addComment(resource.id, comment)
    setComment('')
    setComments(await learningApi.comments(resource.id))
  }

  async function report() {
    if (!reportReason) return
    try {
      await learningApi.reportResource(resource.id, reportReason, '')
      setReportReason('')
      setError('Report sent to community moderators.')
    } catch (reportError) { setError(errorText(reportError)) }
  }

  async function saveResource(event: FormEvent) {
    event.preventDefault()
    try {
      await learningApi.updateResource(resource.id, title.trim(), description.trim(), resourceUrl.trim())
      setEditing(false)
      onChanged()
    } catch (saveError) { setError(errorText(saveError)) }
  }

  async function deleteResource() {
    if (!window.confirm(`Delete "${resource.title}"?`)) return
    try { await learningApi.deleteResource(resource.id); onChanged() }
    catch (deleteError) { setError(errorText(deleteError)) }
  }

  async function openResource() {
    if (!resource.resourceUrl) return
    if (resource.resourceType !== 'PDF') {
      window.open(resource.resourceUrl, '_blank', 'noopener,noreferrer')
      return
    }

    const popup = window.open('about:blank', '_blank')
    try {
      const response = await api.get<Blob>(resource.resourceUrl, { responseType: 'blob' })
      const objectUrl = URL.createObjectURL(response.data)
      if (popup) {
        popup.location.href = objectUrl
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
      } else {
        const download = document.createElement('a')
        download.href = objectUrl
        download.download = `${resource.title}.pdf`
        download.click()
        URL.revokeObjectURL(objectUrl)
      }
    } catch (openError) {
      popup?.close()
      setError(errorText(openError))
    }
  }

  return (
    <article className="min-w-0 rounded-2xl border border-[#e4e9e2] bg-white p-5">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h3 className="break-words font-semibold text-[#304a3f]">{resource.title}</h3><p className="mt-1 text-xs text-[#849087]">{resourceTypeLabel(resource.resourceType)} | Shared by {resource.createdByUsername}</p></div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 self-start">
          {resource.resourceUrl && <button type="button" onClick={() => void openResource()} className="inline-flex h-9 min-h-9 items-center justify-center rounded-lg border border-[#dbe5dc] bg-white px-3 text-xs font-medium leading-none text-[#456151] transition-colors hover:bg-[#f4f7f3]">Open</button>}
          {(owns || canModerate) && <>
            <button type="button" onClick={() => setEditing((value) => !value)} className="inline-flex h-9 min-h-9 items-center justify-center rounded-lg border border-[#dbe5dc] bg-white px-3 text-xs font-medium leading-none text-[#456151] transition-colors hover:bg-[#f4f7f3]">Edit</button>
            <button type="button" onClick={() => void deleteResource()} className="inline-flex h-9 min-h-9 items-center justify-center rounded-lg border border-[#f0d7d2] bg-white px-3 text-xs font-medium leading-none text-[#a1453e] transition-colors hover:bg-[#fff7f5]">Delete</button>
          </>}
        </div>
      </div>
      {editing && <form onSubmit={(event) => void saveResource(event)} className="mt-4 space-y-2">
        <input required minLength={2} maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} className="h-10 w-full rounded-lg border px-3 text-sm" />
        <textarea maxLength={10000} value={description} onChange={(event) => setDescription(event.target.value)} className="min-h-20 w-full rounded-lg border p-3 text-sm" />
        {resource.resourceType !== 'PDF' && <input required type="url" maxLength={2048} value={resourceUrl} onChange={(event) => setResourceUrl(event.target.value)} className="h-10 w-full rounded-lg border px-3 text-sm" />}
        <button className="rounded-lg bg-[#214e43] px-3 py-2 text-xs font-semibold text-white">Save resource</button>
      </form>}
      {resource.description && <p className="mt-3 whitespace-pre-wrap text-sm text-[#718078]">{resource.description}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" disabled={!canContribute} onClick={() => void castVote(1)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${resource.myVote === 1 ? 'bg-[#e3f0e2] text-[#315e49]' : 'bg-[#f3f5f1] text-[#63756a]'}`}>▲ {resource.upvotes}</button>
        <span className="text-xs font-semibold text-[#52685b]">Score {resource.score}</span>
        <button type="button" disabled={!canContribute} onClick={() => void castVote(-1)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${resource.myVote === -1 ? 'bg-[#f8e9e5] text-[#a1453e]' : 'bg-[#f3f5f1] text-[#63756a]'}`}>▼ {resource.downvotes}</button>
        <button type="button" onClick={() => void toggleComments()} className="rounded-lg bg-[#f3f5f1] px-3 py-1.5 text-xs font-semibold text-[#63756a]">Comments ({resource.commentCount})</button>
        {!owns && <select aria-label="Report resource" value={reportReason} onChange={(event) => { setReportReason(event.target.value); if (event.target.value) void report() }} className="ml-auto rounded-lg border border-[#e7ece6] bg-white px-2 py-1.5 text-xs text-[#718078]">
          <option value="">Report...</option><option value="SPAM">Spam</option><option value="INAPPROPRIATE">Inappropriate</option><option value="BROKEN_LINK">Broken link</option><option value="OTHER">Other</option>
        </select>}
      </div>
      {error && <p role="status" className="mt-3 text-xs text-[#718078]">{error}</p>}
      {showComments && <div className="mt-4 space-y-4 border-t border-[#edf0eb] pt-4">
        {comments.map((item) => <CommentThread key={item.id} comment={item} resourceId={resource.id} canComment={canContribute} onChanged={() => { void learningApi.comments(resource.id).then(setComments); onChanged() }} />)}
        {comments.length === 0 && <p className="text-xs text-[#849087]">No comments yet.</p>}
        {canContribute ? <form onSubmit={(event) => void addComment(event)} className="flex gap-2"><input required maxLength={5000} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Add to the discussion" className="h-10 min-w-0 flex-1 rounded-xl border border-[#dfe5de] px-3 text-sm" /><button className="rounded-xl bg-[#214e43] px-4 text-sm font-semibold text-white">Post</button></form> : <p className="text-xs text-[#849087]">Join this community to comment or vote.</p>}
      </div>}
    </article>
  )
}
