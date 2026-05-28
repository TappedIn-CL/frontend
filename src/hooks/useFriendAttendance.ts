import { useEffect, useState } from 'react'
import { supabase } from '../services/supabaseClient'
import { useAuth } from '../context/AuthContext'

export type AttendingFriend = {
  id: string
  username: string | null
  avatar_url: string | null
}

/**
 * Loads accepted friends and their going_to_events directly from Supabase.
 * Returns a stable getter: getFriendsAttending(eventId) → AttendingFriend[]
 */
export function useFriendAttendance(): (eventId: string) => AttendingFriend[] {
  const { user } = useAuth()
  const [friendsByEvent, setFriendsByEvent] = useState<Record<string, AttendingFriend[]>>({})

  useEffect(() => {
    if (!user) return
    let cancelled = false

    async function load() {
      const { data: friendships } = await supabase
        .from('friendships')
        .select('requester_id, addressee_id')
        .eq('status', 'accepted')
        .or(`requester_id.eq.${user!.id},addressee_id.eq.${user!.id}`)

      if (cancelled || !friendships || friendships.length === 0) return

      const friendIds = friendships.map((f: { requester_id: string; addressee_id: string }) =>
        f.requester_id === user!.id ? f.addressee_id : f.requester_id
      )

      const { data: friends } = await supabase
        .from('users')
        .select('id, username, avatar_url, going_to_events')
        .in('id', friendIds)

      if (cancelled || !friends) return

      const map: Record<string, AttendingFriend[]> = {}
      for (const friend of friends as { id: string; username: string | null; avatar_url: string | null; going_to_events: string[] | null }[]) {
        for (const eventId of friend.going_to_events ?? []) {
          if (!map[eventId]) map[eventId] = []
          map[eventId].push({ id: friend.id, username: friend.username, avatar_url: friend.avatar_url })
        }
      }

      setFriendsByEvent(map)
    }

    void load()
    return () => { cancelled = true }
  }, [user])

  return (eventId: string) => friendsByEvent[eventId] ?? []
}
