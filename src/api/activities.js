import Papa from 'papaparse'
import { SHEET_CSV_URL } from '../config'

// 실패하면 1초, 3초 쉬었다가 다시 시도 (인터넷이 잠깐 끊겨도 목록이 뜨도록)
const RETRY_WAITS = [1000, 3000]

async function downloadSheet(tryCount = 0) {
  try {
    const response = await fetch(SHEET_CSV_URL, { signal: AbortSignal.timeout(10000) })
    if (!response.ok) throw new Error(`시트 응답 오류: ${response.status}`)
    return await response.text()
  } catch (err) {
    console.error(err)
    if (tryCount === RETRY_WAITS.length) {
      throw new Error('활동 목록을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.', { cause: err })
    }
    await new Promise(resolve => setTimeout(resolve, RETRY_WAITS[tryCount]))
    return downloadSheet(tryCount + 1)
  }
}

// 구글 시트에서 활동 목록 가져오기
export async function fetchActivities() {
  // 1. 시트 CSV 다운로드
  const csvText = await downloadSheet()

  // 2. CSV → JavaScript 배열로 파싱
  const parsed = Papa.parse(csvText, {
    header: true,        // 첫 줄을 컬럼명으로 사용
    skipEmptyLines: true // 빈 줄 무시
  })
  
  // 3. 결과 배열 반환 (id가 있는 행만)
  return parsed.data.filter(row => row.id)
}