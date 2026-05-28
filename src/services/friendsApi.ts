import { supabase } from './supabaseClient'

export type FriendUser = {
  id: string
  username: string | null
  avatar_url: string | null
}

async function currentUserId(): Promise<string | null> {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.user?.id ?? null
}

export async function fetchFriends(): Promise<FriendUser[]> {
  const uid = await currentUserId()
  if (!uid) return []

  const { data: friendships } = await supabase
    .from('friendships')
    .select('requester_id, addressee_id')
    .eq('status', 'accepted')
    .or(`requester_id.eq.${uid},addressee_id.eq.${uid}`)

  if (!friendships || friendships.length === 0) return []

  const friendIds = friendships.map((f: { requester_id: string; addressee_id: string }) =>
    f.requester_id === uid ? f.addressee_id : f.requester_id
  )

  const { data: users } = await supabase
    .from('users')
    .select('id, username, avatar_url')
    .in('id', friendIds)

  return (users ?? []) as FriendUser[]
}

export async function fetchFriendRequests(): Promise<FriendUser[]> {
  const uid = await currentUserId()
  if (!uid) return []

  const { data: pending } = await supabase
    .from('friendships')
    .select('requester_id')
    .eq('addressee_id', uid)
    .eq('status', 'pending')

  if (!pending || pending.length === 0) return []

  const requesterIds = pending.map((f: { requester_id: string }) => f.requester_id)

  const { data: users } = await supabase
    .from('users')
    .select('id, username, avatar_url')
    .in('id', requesterIds)

  return (users ?? []) as FriendUser[]
}

export async function sendFriendRequest(userId: string): Promise<void> {
  const uid = await currentUserId()
  if (!uid) return
  await supabase
    .from('friendships')
    .insert({ requester_id: uid, addressee_id: userId, status: 'pending' })
}

export async function acceptFriendRequest(requesterId: string): Promise<void> {
  const uid = await currentUserId()
  if (!uid) return
  await supabase
    .from('friendships')
    .update({ status: 'accepted' })
    .eq('requester_id', requesterId)
    .eq('addressee_id', uid)
}

export async function declineFriendRequest(requesterId: string): Promise<void> {
  const uid = await currentUserId()
  if (!uid) return
  await supabase
    .from('friendships')
    .delete()
    .eq('requester_id', requesterId)
    .eq('addressee_id', uid)
}

export async function removeFriend(friendId: string): Promise<void> {
  const uid = await currentUserId()
  if (!uid) return
  // Friendship can exist in either direction
  await supabase
    .from('friendships')
    .delete()
    .or(
      `and(requester_id.eq.${uid},addressee_id.eq.${friendId}),and(requester_id.eq.${friendId},addressee_id.eq.${uid})`
    )
}

export async function searchUsers(q: string): Promise<FriendUser[]> {
  if (!q.trim()) return []
  const { data } = await supabase
    .from('users')
    .select('id, username, avatar_url')
    .ilike('username', `%${q.trim()}%`)
    .limit(15)
  return (data ?? []) as FriendUser[]
}

export async function fetchFriendGoingTo(userId: string): Promise<string[]> {
  const { data } = await supabase
    .from('users')
    .select('going_to_events')
    .eq('id', userId)
    .single()
  return (data?.going_to_events ?? []) as string[]
}

export async function fetchUserProfile(userId: string): Promise<{
  id: string
  username: string | null
  avatar_url: string | null
  is_friend: boolean
  favorites_count: number
  going_to_count: number
} | null> {
  const uid = await currentUserId()

  const { data: user } = await supabase
    .from('users')
    .select('id, username, avatar_url, favorite_events, going_to_events')
    .eq('id', userId)
    .single()

  if (!user) return null

  let is_friend = false
  if (uid) {
    const { data: friendship } = await supabase
      .from('friendships')
      .select('id')
      .eq('status', 'accepted')
      .or(
        `and(requester_id.eq.${uid},addressee_id.eq.${userId}),and(requester_id.eq.${userId},addressee_id.eq.${uid})`
      )
      .maybeSingle()
    is_friend = !!friendship
  }

  return {
    id: user.id,
    username: user.username ?? null,
    avatar_url: user.avatar_url ?? null,
    is_friend,
    favorites_count: (user.favorite_events as string[] | null)?.length ?? 0,
    going_to_count: (user.going_to_events as string[] | null)?.length ?? 0,
  }
}
