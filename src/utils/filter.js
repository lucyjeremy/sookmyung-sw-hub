// 고른 학년이 신청할 수 있는 활동인지
// 시트의 grade 예: "전학년", "4학년", "3학년 이상"
export function matchesGrade(grade, option) {
  const text = (grade || '전학년').trim()
  if (option === '전학년') return text === '전학년'
  if (text === '전학년') return true
  const wanted = parseInt(option)
  const target = parseInt(text)
  return text.includes('이상') ? wanted >= target : wanted === target
}

export function applyFiltersAndSort(activities, selected, keyword = '') {
  let result = [...activities]

  // 검색어 필터링
  if (keyword.trim()) {
    const lower = keyword.toLowerCase()
    result = result.filter(a => 
      (a.title || '').toLowerCase().includes(lower)
    )
  }

  // 활동 사이트
  const sources = selected['활동 사이트'] || []
  if (sources.length > 0) {
    result = result.filter(a => sources.includes(a.source))
  }

  // 세부 분야
  const fields = selected['세부 분야'] || []
  if (fields.length > 0) {
    result = result.filter(a => {
      const activityFields = (a.field || '').split(',').map(s => s.trim())
      return fields.some(f => activityFields.includes(f))
    })
  }

  // 신청 단위
  const teams = selected['신청 단위'] || []
  if (teams.length > 0) {
    result = result.filter(a => teams.includes(a.team))
  }

  // 학년
  const grades = selected['학년'] || []
  if (grades.length > 0) {
    result = result.filter(a => grades.some(g => matchesGrade(a.grade, g)))
  }

  // 시기
  const periods = selected['시기'] || []
  if (periods.length > 0) {
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    const oneWeekLater = new Date(now)
    oneWeekLater.setDate(oneWeekLater.getDate() + 7)
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0)

    result = result.filter(a => {
      const applyEnd = a.applyEnd ? new Date(a.applyEnd.replace(' ', 'T')) : null
      const startDate = a.startDate ? new Date(a.startDate.replace(' ', 'T')) : null
      const endDate = a.endDate ? new Date(a.endDate.replace(' ', 'T')) : null

      return periods.some(p => {
        if (p === '이번 주 마감' && applyEnd) {
          return applyEnd >= now && applyEnd <= oneWeekLater
        }
        if (p === '이번 달 마감' && applyEnd) {
          return applyEnd >= now && applyEnd <= monthEnd
        }
        if (p === '진행 중' && startDate && endDate) {
          return startDate <= now && endDate >= now
        }
        return false
      })
    })
  }

  // 정렬
  const sortOption = (selected['정렬'] || [])[0]
  
  if (sortOption === '신청 마감순') {
    result.sort((a, b) => {
      const aTime = new Date(a.applyEnd?.replace(' ', 'T') || 0).getTime()
      const bTime = new Date(b.applyEnd?.replace(' ', 'T') || 0).getTime()
      return aTime - bTime
    })
  } else if (sortOption === '활동 시작순') {
    result.sort((a, b) => {
      const aTime = new Date(a.startDate?.replace(' ', 'T') || 0).getTime()
      const bTime = new Date(b.startDate?.replace(' ', 'T') || 0).getTime()
      return aTime - bTime
    })
  } else if (sortOption === '최신순') {
    result.sort((a, b) => Number(b.id) - Number(a.id))
  }

  return result
}