import { Link } from 'react-router-dom'
import { useUser } from '../context/user'

// 로그인해야 볼 수 있는 화면을 감쌈. 로그인 상태에 맞는 안내를 대신 보여 줌
function RequireLogin({ feature, children }) {
  const { loginState, error, retry } = useUser()

  if (loginState === 'ready') return children

  if (loginState === 'checking' || loginState === 'loading') {
    return (
      <main className="max-w-2xl mx-auto px-6 py-16 text-center text-gray-500">
        내 정보 불러오는 중...
      </main>
    )
  }

  return (
    <main className="max-w-2xl mx-auto px-6 py-16 text-center">
      <div className="bg-white rounded-xl border border-gray-200 p-8">
        <span className="text-5xl">{loginState === 'error' ? '⚠️' : '🔒'}</span>
        <h2 className="text-xl font-bold text-gray-900 mt-4 mb-2">
          {loginState === 'error' ? '내 정보를 불러오지 못했어요' : '로그인이 필요해요'}
        </h2>
        <p className="text-sm text-gray-600 mb-6">
          {loginState === 'error' ? error : `${feature} 로그인한 사용자만 이용할 수 있습니다.`}
        </p>
        {loginState === 'error' ? (
          <button
            onClick={retry}
            className="bg-purple-700 text-white px-6 py-2 rounded-lg hover:bg-purple-800 font-medium"
          >
            다시 시도
          </button>
        ) : (
          <Link
            to="/login"
            className="inline-block bg-purple-700 text-white px-6 py-2 rounded-lg hover:bg-purple-800 font-medium"
          >
            로그인하러 가기
          </Link>
        )}
      </div>
    </main>
  )
}

export default RequireLogin
