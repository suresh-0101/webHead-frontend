import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../auth/useAuth'
import { communityManagementApi } from '../community/communityManagementApi'

export function AcceptInvitationPage() {
  const { token } = useParams()
  const [searchParams] = useSearchParams()
  const { auth } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function accept() {
    if (!token) return
    setBusy(true)
    setError('')
    try {
      const response = searchParams.get('targeted') === 'true'
        ? await communityManagementApi.acceptTargetedInvitation(token)
        : await communityManagementApi.acceptInvitation(token)
      const result = response.data as { communitySlug: string }
      navigate(`/communities/${result.communitySlug}`, { replace: true })
    } catch (acceptError) {
      if (axios.isAxiosError(acceptError) && typeof acceptError.response?.data === 'object' &&
          acceptError.response.data !== null && 'detail' in acceptError.response.data) {
        setError(String(acceptError.response.data.detail))
      } else {
        setError('This invitation could not be accepted.')
      }
    } finally { setBusy(false) }
  }

  return (
    <div className="mx-auto mt-12 max-w-lg rounded-3xl border border-[#e4e9e2] bg-white p-7 text-center">
      <h1 className="text-2xl font-semibold text-[#203e34]">Community invitation</h1>
      {auth ? <><p className="mt-2 text-sm text-[#78857d]">Accept this invitation to join the community.</p><button disabled={busy} onClick={() => void accept()} className="mt-6 rounded-xl bg-[#214e43] px-5 py-3 text-sm font-semibold text-white">{busy ? 'Joining...' : 'Accept invitation'}</button></>
        : <p className="mt-3 text-sm text-[#78857d]">Sign in to accept this invitation. <Link className="font-semibold text-[#315e49]" to="/login" state={{ from: `/invitations/${token}` }}>Sign in</Link></p>}
      {error && <p role="alert" className="mt-4 text-sm text-[#a1453e]">{error}</p>}
    </div>
  )
}
