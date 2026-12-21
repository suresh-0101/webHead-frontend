import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { activityApi, type UserNotification } from '../community/activityApi'

const labels: Record<string, string> = {
  COMMENT_REPLY: 'replied to your comment',
  RESOURCE_RESPONSE: 'responded to one of your resources',
  JOIN_REQUEST_APPROVE: 'your community request was approved',
  JOIN_REQUEST_REJECT: 'your community request was declined',
  MODERATOR_ACTION: 'a moderator reviewed one of your contributions',
  RESOURCE_VOTED: 'voted on your resource',
  REMOVED_FROM_COMMUNITY: 'removed you from a community',
  CONTENT_REPORTED: 'a resource was reported for review',
  COMMUNITY_INVITATION: 'invited you to join a community',
}

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<UserNotification[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try { setNotifications(await activityApi.notifications()) } catch { setError('Unable to load notifications.') }
  }, [])

  useEffect(() => {
    let active = true
    activityApi.notifications()
      .then((result) => { if (active) setNotifications(result) })
      .catch(() => { if (active) setError('Unable to load notifications.') })
    return () => { active = false }
  }, [])

  async function markRead(id: string) {
    await activityApi.markRead(id)
    await load()
  }

  async function markAllRead() {
    await activityApi.markAllRead()
    await load()
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[0.15em] text-[#8a978f]">Your updates</p><h1 className="mt-1 text-3xl font-semibold text-[#203e34]">Notifications</h1></div>
        <button type="button" onClick={() => void markAllRead()} className="text-sm font-semibold text-[#52745f]">Mark all read</button>
      </div>
      {error && <p role="alert" className="mt-5 text-sm text-[#a1453e]">{error}</p>}
      <div className="mt-6 overflow-hidden rounded-2xl border border-[#e4e9e2] bg-white">
        {notifications.map((notification) => <div key={notification.id} className={`flex items-start gap-4 border-b border-[#edf0eb] p-5 last:border-0 ${notification.read ? '' : 'bg-[#f8faf6]'}`}>
          <span className={`mt-1 size-2 shrink-0 rounded-full ${notification.read ? 'bg-transparent' : 'bg-[#62856d]'}`} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-[#52685b]">{notification.actorUsername ? <strong>{notification.actorUsername} </strong> : 'A community member '}{labels[notification.type] || notification.type.toLowerCase().replaceAll('_', ' ')}</p>
            <time className="mt-1 block text-xs text-[#9aa49d]">{new Date(notification.createdAt).toLocaleString()}</time>
          </div>
          {notification.referenceId && <Link to={notification.type === 'COMMUNITY_INVITATION'
            ? `/invitations/${notification.referenceId}?targeted=true`
            : `/communities/me`} className="text-xs font-semibold text-[#52745f]">View</Link>}
          {!notification.read && <button type="button" onClick={() => void markRead(notification.id)} className="text-xs font-semibold text-[#52745f]">Mark read</button>}
        </div>)}
        {notifications.length === 0 && <p className="p-8 text-center text-sm text-[#849087]">You are all caught up.</p>}
      </div>
    </div>
  )
}
