import { Link, useNavigate } from 'react-router-dom'
import { logout } from '../utils/auth'
import { useUser } from '../context/user'

const MENUS = [
  { to: '/', label: '활동 목록' },
  { to: '/calendar', label: '캘린더' },
  { to: '/report', label: '활동 제보' },
  { to: '/mypage', label: '마이페이지' },
  { to: '/chat', label: '채팅' },
]

function Navbar() {
  const navigate = useNavigate()
  const { loginState, user, isAdmin } = useUser()

  const handleLogout = async () => {
    navigate('/')
    try {
      await logout()
    } catch (err) {
      alert(err.message)
    }
  }

  const links = (
    <>
      {MENUS.map(menu => (
        <Link
          key={menu.to}
          to={menu.to}
          className="text-gray-700 hover:text-purple-700 font-medium whitespace-nowrap"
        >
          {menu.label}
        </Link>
      ))}
      {isAdmin && (
        <Link to="/admin" className="text-red-600 hover:text-red-700 font-bold whitespace-nowrap">
          관리자
        </Link>
      )}
    </>
  )

  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        <Link to="/" className="flex items-center gap-2">
          <span className="text-2xl">🎓</span>
          <span className="text-xl font-bold text-purple-700">
            숙명 SW 비교과 Hub
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          {links}
        </div>

        {/* 로그인 여부를 확인하는 동안에는 버튼을 비워 둠 (로그인 버튼이 잠깐 보였다 사라지지 않게) */}
        {loginState === 'guest' ? (
          <Link 
            to="/login"
            className="bg-purple-700 text-white px-4 py-2 rounded-lg hover:bg-purple-800 font-medium text-sm whitespace-nowrap"
          >
            로그인
          </Link>
        ) : loginState === 'checking' ? null : (
          <div className="flex items-center gap-3">
            {user && (
              <span className="text-sm text-gray-700 hidden md:inline">
                <span className="font-semibold">{user.name}</span> 님
              </span>
            )}
            <button 
              onClick={handleLogout}
              className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 font-medium text-sm whitespace-nowrap"
            >
              로그아웃
            </button>
          </div>
        )}

      </div>

      {/* 휴대폰: 메뉴를 아래 줄에 표시 */}
      <div className="md:hidden flex gap-5 mt-3 text-sm overflow-x-auto">
        {links}
      </div>
    </nav>
  )
}

export default Navbar
