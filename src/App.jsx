import { useState, useEffect, useMemo } from 'react'
import { HashRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import SiteLinks from './components/SiteLinks'
import ActivityCard from './components/ActivityCard'
import FilterBar from './components/FilterBar'
import SearchBar from './components/SearchBar'
import RequireLogin from './components/RequireLogin'
import MyPage from './pages/MyPage'
import CalendarPage from './pages/CalendarPage'
import ReportPage from './pages/ReportPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import ChatPage from './pages/ChatPage'
import AdminPage from './pages/AdminPage'
import { fetchActivities } from './api/activities'
import { applyFiltersAndSort } from './utils/filter'

function HomePage({ activities, loading, error, selected, onToggle, keyword, onKeywordChange }) {
  const visibleActivities = useMemo(
    () => applyFiltersAndSort(activities, selected, keyword),
    [activities, selected, keyword]
  )

  return (
    <main className="max-w-7xl mx-auto px-6 py-8">
      <SiteLinks />
      <SearchBar value={keyword} onChange={onKeywordChange} />
      <FilterBar selected={selected} onToggle={onToggle} activities={activities} />

      <div className="text-sm text-gray-600 mb-4">
        {loading ? (
          '활동 불러오는 중...'
        ) : !error && (
          <>
            활동 <span className="font-semibold text-gray-900">{visibleActivities.length}개</span>
            {visibleActivities.length !== activities.length && (
              <span className="text-gray-400"> (전체 {activities.length}개)</span>
            )}
          </>
        )}
      </div>

      {!loading && !error && visibleActivities.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleActivities.map(activity => (
            <ActivityCard key={activity.id} activity={activity} />
          ))}
        </div>
      )}

      {!loading && !error && visibleActivities.length === 0 && (
        <div className="text-center text-gray-500 py-12">
          {activities.length === 0 
            ? '아직 등록된 활동이 없어요.' 
            : '조건에 맞는 활동이 없어요. 필터를 조정해보세요.'}
        </div>
      )}
    </main>
  )
}

function App() {
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [tryCount, setTryCount] = useState(0)

  // 필터 상태 — 메인이랑 캘린더가 공유
  const [selected, setSelected] = useState({})
  const [keyword, setKeyword] = useState('')

  useEffect(() => {
    fetchActivities()
      .then(setActivities)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [tryCount])

  const handleRetry = () => {
    setError(null)
    setLoading(true)
    setTryCount(count => count + 1)
  }

  const handleToggle = (group, option) => {
    setSelected(prev => {
      const current = prev[group] || []
      const isOn = current.includes(option)
      if (group === '정렬') {
        return { ...prev, [group]: isOn ? [] : [option] }
      }
      return {
        ...prev,
        [group]: isOn ? current.filter(o => o !== option) : [...current, option],
      }
    })
  }

  return (
    <HashRouter>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        {error && (
          <div className="bg-red-50 border-b border-red-200 px-6 py-3 text-sm text-red-700 text-center">
            {error}{' '}
            <button onClick={handleRetry} className="font-semibold underline">
              다시 시도
            </button>
          </div>
        )}
        <Routes>
          <Route 
            path="/" 
            element={
              <HomePage 
                activities={activities} 
                loading={loading} 
                error={error}
                selected={selected}
                onToggle={handleToggle}
                keyword={keyword}
                onKeywordChange={setKeyword}
              />
            } 
          />
          <Route 
            path="/calendar" 
            element={
              <CalendarPage 
                activities={activities}
                selected={selected}
                keyword={keyword}
              />
            } 
          />
          <Route
            path="/mypage"
            element={
              <RequireLogin feature="마이페이지는">
                <MyPage activities={activities} />
              </RequireLogin>
            }
          />
          <Route
            path="/report"
            element={<RequireLogin feature="활동 제보는"><ReportPage /></RequireLogin>}
          />
          <Route
            path="/chat"
            element={<RequireLogin feature="채팅은"><ChatPage /></RequireLogin>}
          />
          <Route
            path="/admin"
            element={<RequireLogin feature="관리자 페이지는"><AdminPage /></RequireLogin>}
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Routes>
      </div>
    </HashRouter>
  )
}

export default App
