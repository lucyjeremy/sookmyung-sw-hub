// 외부 데이터 소스 URL
export const SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQEhur5fVTFj6Olghs3LUH0NANkHnhh0wgkQ6obio_9PKZ131mnC_4vS-HI6-CVuTy9-9ZMaD0P8H8m/pub?output=csv'

// 로그인·회원 데이터 서버 (Supabase)
// 이 키는 공개용이라 코드에 있어도 됨. 누가 무엇을 읽고 쓸 수 있는지는 서버의 규칙이 정함 (supabase/migrations)
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://umyibswvjklhvuswwuzv.supabase.co'
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_OhB7Bi8UaOSWnnaJwUO0oA_zl-OmmRb'
