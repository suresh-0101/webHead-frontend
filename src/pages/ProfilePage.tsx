import { useEffect, useState, type FormEvent } from 'react'
import axios from 'axios'
import { useAuth } from '../auth/useAuth'
import { authApi, type ContributionSummary } from '../api/authApi'
import { communityApi, type Community } from '../community/communityApi'

function messageFrom(error: unknown) {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data
    if (typeof body === 'object' && body !== null && 'detail' in body && typeof body.detail === 'string') {
      return body.detail
    }
    if (!error.response) return 'Cannot reach the server.'
  }
  return 'Could not update your profile.'
}

export function ProfilePage() {
  const { auth, updateProfile } = useAuth()
  const [username, setUsername] = useState(auth?.user.username ?? '')
  const [email, setEmail] = useState(auth?.user.email ?? '')
  const [fullName, setFullName] = useState(auth?.user.fullName ?? '')
  const [profileImage, setProfileImage] = useState(auth?.user.profileImage ?? '')
  const [bio, setBio] = useState(auth?.user.bio ?? '')
  const [communities, setCommunities] = useState<Community[]>([])
  const [contributions, setContributions] = useState<ContributionSummary | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([communityApi.mine(), authApi.getContributions()])
      .then(([joined, summary]) => {
        if (active) {
          setCommunities(joined)
          setContributions(summary)
        }
      })
      .catch(() => {
        if (active) setError('Could not load profile activity.')
      })
    return () => { active = false }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    setError('')
    try {
      await updateProfile({
        username: username.trim(),
        email: email.trim(),
        fullName,
        profileImage,
        bio,
      })
      setMessage('Profile updated.')
    } catch (submitError) {
      setError(messageFrom(submitError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#8a978f]">Your account</p>
      <h1 className="mt-1 text-3xl font-semibold text-[#203e34]">Profile</h1>
      <form onSubmit={(event) => void submit(event)} className="mt-7 space-y-5 rounded-3xl border border-[#e3e8e1] bg-white p-6 sm:p-8">
        <label className="block text-sm font-semibold text-[#40574d]">Username
          <input required minLength={3} maxLength={50} value={username} onChange={(event) => setUsername(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#dfe5de] px-3.5 font-normal outline-none focus:border-[#527c63]" />
        </label>
        <label className="block text-sm font-semibold text-[#40574d]">Email
          <input required type="email" maxLength={255} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#dfe5de] px-3.5 font-normal outline-none focus:border-[#527c63]" />
        </label>
        <label className="block text-sm font-semibold text-[#40574d]">Full name
          <input maxLength={255} value={fullName} onChange={(event) => setFullName(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#dfe5de] px-3.5 font-normal outline-none focus:border-[#527c63]" />
        </label>
        <label className="block text-sm font-semibold text-[#40574d]">Profile image URL
          <input type="url" maxLength={2048} value={profileImage} onChange={(event) => setProfileImage(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#dfe5de] px-3.5 font-normal outline-none focus:border-[#527c63]" placeholder="https://..." />
        </label>
        <label className="block text-sm font-semibold text-[#40574d]">Bio
          <textarea maxLength={5000} value={bio} onChange={(event) => setBio(event.target.value)} className="mt-2 min-h-28 w-full rounded-xl border border-[#dfe5de] px-3.5 py-3 font-normal outline-none focus:border-[#527c63]" />
        </label>
        {error && <p role="alert" className="rounded-xl bg-[#fff4f2] p-3 text-sm text-[#a1453e]">{error}</p>}
        {message && <p role="status" className="rounded-xl bg-[#edf5ed] p-3 text-sm text-[#426951]">{message}</p>}
        <button type="submit" disabled={busy} className="h-11 rounded-xl bg-[#214e43] px-5 text-sm font-semibold text-white disabled:opacity-60">
          {busy ? 'Saving...' : 'Save profile'}
        </button>
      </form>
      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#e4e9e2] bg-white p-5">
          <h2 className="font-semibold text-[#304a3f]">Contributions</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 text-center">
            {[
              ['Modules', contributions?.modules ?? 0],
              ['Resources', contributions?.resources ?? 0],
              ['Comments', contributions?.comments ?? 0],
            ].map(([label, count]) => <div key={label} className="rounded-xl bg-[#f7f8f5] p-3"><p className="text-xl font-semibold text-[#315e49]">{count}</p><p className="mt-1 text-xs text-[#849087]">{label}</p></div>)}
          </div>
        </div>
        <div className="rounded-2xl border border-[#e4e9e2] bg-white p-5">
          <h2 className="font-semibold text-[#304a3f]">Joined communities</h2>
          {communities.length === 0 ? <p className="mt-3 text-sm text-[#849087]">You have not joined any communities yet.</p> : <div className="mt-3 space-y-2">{communities.map((community) => <div key={community.id} className="flex items-center justify-between gap-2 text-sm"><span className="truncate text-[#52685b]">{community.name}</span><span className="text-[10px] font-bold uppercase text-[#829287]">{community.myRole}</span></div>)}</div>}
        </div>
      </section>
    </div>
  )
}
