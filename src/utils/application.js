import { supabase, unwrap } from '../api/supabase'

// 가능한 상태
export const STATUS_OPTIONS = ['신청완료', '활동중', '활동완료']

// 전체 상태 데이터: { activityId: status }
export async function getStatuses(userId) {
  const rows = unwrap(
    await supabase.from('application_statuses').select('activity_id, status').eq('user_id', userId)
  )
  return Object.fromEntries(rows.map(row => [row.activity_id, row.status]))
}

// 상태 저장 (status가 null이면 해제)
export async function saveStatus(userId, activityId, status) {
  if (status) {
    unwrap(
      await supabase.from('application_statuses').upsert(
        { activity_id: activityId, status },
        { onConflict: 'user_id,activity_id' }
      )
    )
  } else {
    unwrap(
      await supabase.from('application_statuses').delete()
        .eq('user_id', userId).eq('activity_id', activityId)
    )
  }
}
