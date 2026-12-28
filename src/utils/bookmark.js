import { supabase, unwrap } from '../api/supabase'

// 북마크한 활동 id 목록
export async function getBookmarks(userId) {
  const rows = unwrap(
    await supabase.from('bookmarks').select('activity_id').eq('user_id', userId).order('created_at')
  )
  return rows.map(row => row.activity_id)
}

// 북마크 저장 (on이 false면 해제)
export async function saveBookmark(userId, activityId, on) {
  if (on) {
    unwrap(
      await supabase.from('bookmarks').upsert(
        { activity_id: activityId },
        { onConflict: 'user_id,activity_id', ignoreDuplicates: true }
      )
    )
  } else {
    unwrap(
      await supabase.from('bookmarks').delete().eq('user_id', userId).eq('activity_id', activityId)
    )
  }
}
