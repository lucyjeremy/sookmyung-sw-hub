import { supabase, unwrap } from '../api/supabase'

// 서버의 줄 → 화면에서 쓰는 모양
const toReport = (row) => ({
  id: row.id,
  title: row.title,
  organization: row.organization,
  applyLink: row.apply_link,
  description: row.description,
  status: row.status,
  adminComment: row.admin_comment,
  createdAt: row.created_at,
  authorName: row.author?.name,
})

// 제보 등록 (제보자와 '대기' 상태는 서버가 채움)
export async function addReport({ title, organization, applyLink, description }) {
  unwrap(
    await supabase.from('reports').insert({
      title: title.trim(),
      organization: organization.trim(),
      apply_link: applyLink.trim(),
      description: description.trim(),
    })
  )
}

// 내 제보만 가져오기
export async function getMyReports(userId) {
  const rows = unwrap(
    await supabase.from('reports').select().eq('user_id', userId).order('created_at')
  )
  return rows.map(toReport)
}

export async function deleteReport(reportId) {
  unwrap(await supabase.from('reports').delete().eq('id', reportId))
}

// 관리자: 전체 제보 (관리자가 아니면 서버가 본인 제보만 돌려줌)
export async function getAllReports() {
  const rows = unwrap(
    await supabase.from('reports').select('*, author:profiles(name)').order('created_at')
  )
  return rows.map(toReport)
}

// 관리자: 제보 상태 변경 + 코멘트
export async function updateReportStatus(reportId, status, adminComment) {
  unwrap(
    await supabase.from('reports')
      .update({ status, admin_comment: adminComment.trim(), reviewed_at: new Date().toISOString() })
      .eq('id', reportId)
      .select('id').single()
  )
}
