import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_KEY } from '../config'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

// 메일로 받은 번호를 확인할 때만 쓰는 연결. 로그인 상태를 저장하지 않아서,
// 새 비밀번호 저장까지 끝나기 전에는 화면이 로그인된 상태로 바뀌지 않음
export const codeClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storageKey: 'email-code', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})

export const SERVER_MESSAGE = '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.'

// 요청 결과에서 데이터만 꺼냄. 실패했으면 화면에 보여 줄 문구로 바꿔서 던짐
export function unwrap({ data, error }) {
  if (!error) return data
  console.error(error)
  // P0001: DB 함수가 직접 적어 둔 안내 문구 (예: 존재하지 않는 회원입니다.)
  throw new Error(error.code === 'P0001' ? error.message : SERVER_MESSAGE)
}
