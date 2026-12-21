import { useCallback, useEffect, useState, type FormEvent } from 'react'
import axios from 'axios'
import { communityManagementApi, type CommunityInvitation, type CommunityMember, type InvitationMetadata, type JoinRequest } from '../community/communityManagementApi'
import { learningApi, type ContentReport } from '../community/learningApi'

function messageFrom(error: unknown) {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data
    if (typeof body === 'object' && body !== null && 'detail' in body && typeof body.detail === 'string') return body.detail
  }
  return 'Could not complete the request.'
}

export function CommunityManagementPanel({ slug, role }: { slug: string; role: string }) {
  const [members, setMembers] = useState<CommunityMember[]>([])
  const [requests, setRequests] = useState<JoinRequest[]>([])
  const [reports, setReports] = useState<ContentReport[]>([])
  const [invitationList, setInvitationList] = useState<InvitationMetadata[]>([])
  const [inviteeEmail, setInviteeEmail] = useState('')
  const [expiresInDays, setExpiresInDays] = useState('')
  const [maxUses, setMaxUses] = useState('')
  const [invitation, setInvitation] = useState<CommunityInvitation | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isOwner = role === 'OWNER'

  const load = useCallback(async () => {
    try {
      const [memberList, requestList, reportList, inviteList] = await Promise.all([
        communityManagementApi.members(slug),
        communityManagementApi.pendingRequests(slug).catch(() => []),
        learningApi.reports(slug).catch(() => []),
        communityManagementApi.invitations(slug).catch(() => []),
      ])
      setMembers(memberList)
      setRequests(requestList)
      setReports(reportList)
      setInvitationList(inviteList)
    } catch (loadError) { setError(messageFrom(loadError)) }
  }, [slug])

  useEffect(() => {
    let active = true
    Promise.all([
      communityManagementApi.members(slug),
      communityManagementApi.pendingRequests(slug).catch(() => []),
      learningApi.reports(slug).catch(() => []),
      communityManagementApi.invitations(slug).catch(() => []),
    ]).then(([memberList, requestList, reportList, inviteList]) => {
      if (active) {
        setMembers(memberList)
        setRequests(requestList)
        setReports(reportList)
        setInvitationList(inviteList)
      }
    }).catch((loadError: unknown) => { if (active) setError(messageFrom(loadError)) })
    return () => { active = false }
  }, [slug])

  async function review(requestId: string, action: 'APPROVE' | 'REJECT') {
    setBusy(true)
    setError('')
    try { await communityManagementApi.reviewRequest(requestId, action); await load() }
    catch (reviewError) { setError(messageFrom(reviewError)) }
    finally { setBusy(false) }
  }

  async function changeRole(member: CommunityMember, roleValue: 'MEMBER' | 'MODERATOR') {
    setBusy(true)
    setError('')
    try { await communityManagementApi.updateRole(slug, member.userId, roleValue); await load() }
    catch (roleError) { setError(messageFrom(roleError)) }
    finally { setBusy(false) }
  }

  async function removeMember(member: CommunityMember) {
    if (!window.confirm(`Remove ${member.fullName || member.username} from this community?`)) return
    setBusy(true)
    setError('')
    try { await communityManagementApi.removeMember(slug, member.userId); await load() }
    catch (removeError) { setError(messageFrom(removeError)) }
    finally { setBusy(false) }
  }

  async function createInvitation(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setInvitation(null)
    try {
      setInvitation(await communityManagementApi.createInvitation(
        slug,
        inviteeEmail.trim(),
        expiresInDays ? Number(expiresInDays) : null,
        maxUses ? Number(maxUses) : null,
      ))
    } catch (inviteError) { setError(messageFrom(inviteError)) }
    finally { setBusy(false) }
  }

  async function reviewReport(reportId: string, action: 'HIDDEN' | 'REMOVED' | 'DISMISSED') {
    setBusy(true)
    setError('')
    try { await learningApi.reviewReport(reportId, action); await load() }
    catch (reviewError) { setError(messageFrom(reviewError)) }
    finally { setBusy(false) }
  }

  async function revokeInvitation(id: string) {
    setBusy(true)
    setError('')
    try { await communityManagementApi.revokeInvitation(id); setInvitationList(await communityManagementApi.invitations(slug)) }
    catch (revokeError) { setError(messageFrom(revokeError)) }
    finally { setBusy(false) }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#e4e9e2] bg-white p-5">
        <div className="flex items-center justify-between"><h2 className="font-semibold text-[#304a3f]">Members</h2><span className="text-xs text-[#849087]">{members.length} total</span></div>
        <div className="mt-4 divide-y divide-[#edf0eb]">
          {members.map((member) => (
            <div key={member.userId} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div><p className="text-sm font-semibold text-[#40574d]">{member.fullName || member.username}</p><p className="text-xs text-[#849087]">@{member.username}</p></div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#f3f5f1] px-2.5 py-1 text-[10px] font-bold uppercase text-[#6e8075]">{member.role}</span>
                {isOwner && member.role !== 'OWNER' && (
                  <select value={member.role} disabled={busy} onChange={(event) => void changeRole(member, event.target.value as 'MEMBER' | 'MODERATOR')} aria-label={`Role for ${member.username}`} className="h-8 rounded-lg border px-2 text-xs">
                    <option value="MEMBER">Member</option><option value="MODERATOR">Moderator</option>
                  </select>
                )}
                {(isOwner || role === 'MODERATOR') && member.role !== 'OWNER' && <button type="button" disabled={busy} onClick={() => void removeMember(member)} className="text-xs font-semibold text-[#a1453e] disabled:opacity-50">Remove</button>}
              </div>
            </div>
          ))}
        </div>
      </section>

      {(isOwner || role === 'MODERATOR') && <section className="rounded-2xl border border-[#e4e9e2] bg-white p-5">
        <div className="flex items-center justify-between"><h2 className="font-semibold text-[#304a3f]">Private join requests</h2><span className="text-xs text-[#849087]">{requests.length} pending</span></div>
        {requests.length === 0 ? <p className="mt-3 text-sm text-[#849087]">No pending requests.</p> : (
          <div className="mt-3 divide-y divide-[#edf0eb]">
            {requests.map((request) => <div key={request.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div><p className="text-sm font-semibold text-[#40574d]">{request.fullName || request.username}</p><p className="text-xs text-[#849087]">Requested {new Date(request.createdAt).toLocaleDateString()}</p></div>
              <div className="flex gap-2"><button type="button" disabled={busy} onClick={() => void review(request.id, 'APPROVE')} className="rounded-lg bg-[#214e43] px-3 py-1.5 text-xs font-semibold text-white">Approve</button><button type="button" disabled={busy} onClick={() => void review(request.id, 'REJECT')} className="rounded-lg border border-[#e7d4d0] px-3 py-1.5 text-xs font-semibold text-[#a1453e]">Reject</button></div>
            </div>)}
          </div>
        )}
      </section>}

      {(isOwner || role === 'MODERATOR') && <section className="rounded-2xl border border-[#e4e9e2] bg-white p-5">
        <div className="flex items-center justify-between"><h2 className="font-semibold text-[#304a3f]">Reported resources</h2><span className="text-xs text-[#849087]">{reports.length} pending</span></div>
        {reports.length === 0 ? <p className="mt-3 text-sm text-[#849087]">No pending reports.</p> : <div className="mt-3 space-y-3">
          {reports.map((report) => <div key={report.id} className="rounded-xl border border-[#edf0eb] p-3">
            <p className="text-sm font-semibold text-[#40574d]">{report.reason} <span className="font-normal text-[#849087]">by {report.reporterUsername}</span></p>
            {report.description && <p className="mt-1 text-xs text-[#849087]">{report.description}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => void reviewReport(report.id, 'HIDDEN')} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Hide</button>
              <button type="button" disabled={busy} onClick={() => void reviewReport(report.id, 'REMOVED')} className="rounded-lg border border-[#efd1cb] px-3 py-1.5 text-xs font-semibold text-[#a1453e]">Remove</button>
              <button type="button" disabled={busy} onClick={() => void reviewReport(report.id, 'DISMISSED')} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Dismiss</button>
            </div>
          </div>)}
        </div>}
      </section>}

      {(isOwner || role === 'MODERATOR') && (
        <section className="rounded-2xl border border-[#e4e9e2] bg-white p-5">
          <h2 className="font-semibold text-[#304a3f]">Invite members</h2>
          <form onSubmit={(event) => void createInvitation(event)} className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
            <input type="email" maxLength={255} value={inviteeEmail} onChange={(event) => setInviteeEmail(event.target.value)} placeholder="Invitee email (optional)" className="h-10 min-w-0 rounded-xl border border-[#dfe5de] px-3 text-xs" />
            <input type="number" min={1} max={365} value={expiresInDays} onChange={(event) => setExpiresInDays(event.target.value)} placeholder="Expires in days (optional)" className="h-10 min-w-0 rounded-xl border border-[#dfe5de] px-3 text-xs" />
            <input type="number" min={1} max={1000} value={maxUses} onChange={(event) => setMaxUses(event.target.value)} placeholder="Maximum uses (optional)" className="h-10 min-w-0 rounded-xl border border-[#dfe5de] px-3 text-xs" />
            <button disabled={busy} className="h-10 rounded-xl bg-[#214e43] px-4 text-xs font-semibold text-white">Generate link</button>
          </form>
          {invitation && <div className="mt-4 rounded-xl bg-[#edf5ed] p-3 text-xs text-[#40574d]">
            <p className="font-semibold">Copy this link; it is only shown once.</p>
            <code className="mt-2 block break-all">{`${window.location.origin}/invitations/${invitation.token}`}</code>
            {invitation.expiresAt && <p className="mt-2">Expires {new Date(invitation.expiresAt).toLocaleString()}</p>}
          </div>}
          {invitationList.length > 0 && <div className="mt-4 space-y-2 border-t border-[#edf0eb] pt-3">
            {invitationList.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
              <span className="text-[#718078]">{item.usageCount}{item.maxUses ? ` / ${item.maxUses}` : ''} uses{item.expiresAt ? ` | Expires ${new Date(item.expiresAt).toLocaleDateString()}` : ''}</span>
              {item.active && <button type="button" disabled={busy} onClick={() => void revokeInvitation(item.id)} className="font-semibold text-[#a1453e]">Revoke</button>}
              {!item.active && <span className="text-[#9aa49d]">Inactive</span>}
            </div>)}
          </div>}
        </section>
      )}
      {error && <p role="alert" className="rounded-xl bg-[#fff4f2] p-3 text-sm text-[#a1453e]">{error}</p>}
    </div>
  )
}
