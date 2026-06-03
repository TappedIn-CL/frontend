import api from '../api'

export type FriendUser = {
  id: string
  username: string | null
  avatar_url: string | null
}

export async function fetchFriends(): Promise<FriendUser[]> {
  const { data } = await api.get<FriendUser[]>('/users/me/friends')
  return data ?? []
}

export async function fetchFriendRequests(): Promise<FriendUser[]> {
  const { data } = await api.get<FriendUser[]>('/users/me/friends/requests')
  return data ?? []
}

export async function fetchSentFriendRequests(): Promise<FriendUser[]> {
  const { data } = await api.get<FriendUser[]>('/users/me/friends/sent')
  return data ?? []
}

export async function sendFriendRequest(userId: string): Promise<void> {
  await api.post('/users/me/friends/request', null, { params: { user_id: userId } })
}

export async function acceptFriendRequest(requesterId: string): Promise<void> {
  await api.post(`/users/me/friends/accept/${requesterId}`)
}

export async function declineFriendRequest(requesterId: string): Promise<void> {
  await api.delete(`/users/me/friends/${requesterId}`)
}

export async function removeFriend(friendId: string): Promise<void> {
  await api.delete(`/users/me/friends/${friendId}`)
}

export async function searchUsers(q: string): Promise<FriendUser[]> {
  const { data } = await api.get<FriendUser[]>('/users/search', { params: { q } })
  return data ?? []
}

export async function fetchFriendGoingTo(userId: string): Promise<string[]> {
  const { data } = await api.get<{ going_to_events: string[] }>(`/users/${userId}/going-to`)
  return data?.going_to_events ?? []
}

export async function fetchFriendsGoingMap(): Promise<Map<string, FriendUser[]>> {
  const friends = await fetchFriends()
  if (friends.length === 0) return new Map()
  const goingLists = await Promise.all(friends.map((f) => fetchFriendGoingTo(f.id).then((ids) => ({ friend: f, ids }))))
  const map = new Map<string, FriendUser[]>()
  for (const { friend, ids } of goingLists) {
    for (const eventId of ids) {
      const existing = map.get(eventId) ?? []
      existing.push(friend)
      map.set(eventId, existing)
    }
  }
  return map
}

export async function fetchUserProfile(userId: string): Promise<{
  id: string
  username: string | null
  avatar_url: string | null
  is_friend: boolean
  favorites_count: number
  going_to_count: number
}> {
  const { data } = await api.get(`/users/${userId}/profile`)
  return data
}
