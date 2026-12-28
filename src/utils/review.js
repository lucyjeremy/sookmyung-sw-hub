import { supabase, unwrap } from '../api/supabase'

// 서버의 줄 → 화면에서 쓰는 모양
const toReview = (row) => ({
  id: row.id,
  activityId: row.activity_id,
  activityTitle: row.activity_title,
  content: row.content,
  rating: row.rating,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

// 내 후기 전체
export async function getReviews(userId) {
  const rows = unwrap(
    await supabase.from('reviews').select().eq('user_id', userId).order('created_at')
  )
  return rows.map(toReview)
}

// 후기 추가 (활동완료한 활동만. 서버 규칙에서도 확인함)
export async function addReview(activityId, activityTitle, content, rating) {
  const row = unwrap(
    await supabase.from('reviews')
      .insert({ activity_id: activityId, activity_title: activityTitle, content, rating })
      .select().single()
  )
  return toReview(row)
}

// 후기 수정
export async function updateReview(reviewId, content, rating) {
  const row = unwrap(
    await supabase.from('reviews')
      .update({ content, rating, updated_at: new Date().toISOString() })
      .eq('id', reviewId)
      .select().single()
  )
  return toReview(row)
}

// 후기 삭제
export async function deleteReview(reviewId) {
  unwrap(await supabase.from('reviews').delete().eq('id', reviewId))
}
