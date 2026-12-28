import { supabase, unwrap } from '../api/supabase'

// 상대 이메일로 채팅방 열기 (이미 있으면 그 방). 방 id를 돌려줌
export async function startChat(otherEmail) {
  return unwrap(await supabase.rpc('start_chat', { other_email: otherEmail }))
}

// 내가 참여 중인 채팅방 목록
export async function getMyRooms(myId) {
  const rows = unwrap(
    await supabase.from('chat_rooms')
      .select(`
        id, created_at,
        a:profiles!chat_rooms_user_a_fkey(id, name),
        b:profiles!chat_rooms_user_b_fkey(id, name)
      `)
      .order('created_at', { ascending: false })
  )
  return rows.map(row => ({
    id: row.id,
    createdAt: row.created_at,
    otherName: (row.a.id === myId ? row.b : row.a).name,
  }))
}

// 특정 채팅방의 메시지 (최근 200개)
export async function getRoomMessages(roomId) {
  const rows = unwrap(
    await supabase.from('chat_messages')
      .select('id, sender_id, content, created_at')
      .eq('room_id', roomId)
      .order('id', { ascending: false })
      .limit(200)
  )
  return rows.reverse().map(row => ({
    id: row.id,
    senderId: row.sender_id,
    content: row.content,
    createdAt: row.created_at,
  }))
}

// 메시지 보내기
export async function sendMessage(roomId, content) {
  unwrap(await supabase.from('chat_messages').insert({ room_id: roomId, content }))
}

// 채팅방 삭제 (상대방 화면에서도 사라짐)
export async function deleteRoom(roomId) {
  unwrap(await supabase.from('chat_rooms').delete().eq('id', roomId))
}
