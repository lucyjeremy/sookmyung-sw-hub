import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import SignupCodeForm from '../components/SignupCodeForm'
import { login, resendSignupCode } from '../utils/auth'

function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [needCode, setNeedCode] = useState(false)

  const account = { email: email.trim().toLowerCase(), password }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSending(true)
    try {
      await login(account.email, password)
      navigate('/')
    } catch (err) {
      if (err.code === 'email_not_confirmed') await sendCodeAgain()
      else setError(err.message)
      setSending(false)
    }
  }

  // 가입할 때 번호를 입력하지 않고 나간 경우: 번호를 다시 보내고 입력 화면으로
  const sendCodeAgain = async () => {
    try {
      await resendSignupCode(account.email)
    } catch (err) {
      // 1분 안에 보낸 번호가 있으면 그 번호를 그대로 쓰면 됨
      if (err.code !== 'over_email_send_rate_limit') {
        setError(err.message)
        return
      }
    }
    setNeedCode(true)
  }

  if (needCode) {
    return (
      <main className="max-w-md mx-auto px-6 py-16">
        <div className="bg-white rounded-xl border border-gray-200 p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            이메일 확인
          </h1>
          <SignupCodeForm account={account} onBack={() => setNeedCode(false)} />
        </div>
      </main>
    )
  }

  return (
    <main className="max-w-md mx-auto px-6 py-16">
      <div className="bg-white rounded-xl border border-gray-200 p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6 text-center">
          로그인
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-semibold text-gray-700 block mb-1">
              이메일
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@sm.ac.kr"
              autoComplete="email"
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-700 block mb-1">
              비밀번호
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
            />
          </div>

          {error && (
            <div className="text-sm text-red-600 bg-red-50 rounded p-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={sending}
            className="w-full bg-purple-700 text-white py-2 rounded-lg hover:bg-purple-800 font-medium disabled:opacity-50"
          >
            {sending ? '로그인 중...' : '로그인'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600 space-y-2">
          <div>
            아직 회원이 아니신가요?{' '}
            <Link to="/signup" className="text-purple-700 hover:underline font-medium">
              회원가입
            </Link>
          </div>
          <div>
            비밀번호를 잊으셨나요?{' '}
            <Link to="/reset-password" state={{ email }} className="text-purple-700 hover:underline font-medium">
              비밀번호 찾기
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}

export default LoginPage
