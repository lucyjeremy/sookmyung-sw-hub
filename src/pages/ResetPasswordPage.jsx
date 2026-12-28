import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import CodeInput from '../components/CodeInput'
import { sendResetCode, resetPassword, checkNewPassword } from '../utils/auth'

const inputClass = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500'
const buttonClass = 'w-full bg-purple-700 text-white py-2 rounded-lg hover:bg-purple-800 font-medium disabled:opacity-50'

function ResetPasswordPage() {
  const navigate = useNavigate()
  const location = useLocation()
  // 로그인 화면에서 입력하던 이메일이 있으면 그대로 가져옴
  const [emailInput, setEmailInput] = useState(location.state?.email ?? '')
  const [codeSent, setCodeSent] = useState(false)
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [passwordCheck, setPasswordCheck] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const email = emailInput.trim().toLowerCase()

  // 1단계: 확인 번호 받기
  const handleSend = async (e) => {
    e.preventDefault()
    setError('')
    setSending(true)
    try {
      await sendResetCode(email)
      setCodeSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  // 2단계: 번호 확인하고 새 비밀번호 저장
  const handleReset = async (e) => {
    e.preventDefault()

    const problem = checkNewPassword(password, passwordCheck)
    setError(problem)
    if (problem) return

    setSending(true)
    try {
      await resetPassword(email, code, password)
      navigate('/')
    } catch (err) {
      setError(err.message)
      setSending(false)
    }
  }

  const errorBox = error && (
    <div className="text-sm text-red-600 bg-red-50 rounded p-2">
      {error}
    </div>
  )

  return (
    <main className="max-w-md mx-auto px-6 py-16">
      <div className="bg-white rounded-xl border border-gray-200 p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6 text-center">
          비밀번호 찾기
        </h1>

        {!codeSent ? (
          <form onSubmit={handleSend} className="space-y-4">
            <p className="text-sm text-gray-600">
              가입한 이메일로 확인 번호를 보내 드려요.
            </p>
            <div>
              <label htmlFor="email" className="text-sm font-semibold text-gray-700 block mb-1">
                이메일
              </label>
              <input
                id="email"
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="user@sm.ac.kr"
                autoComplete="email"
                required
                className={inputClass}
              />
            </div>
            {errorBox}
            <button type="submit" disabled={sending} className={buttonClass}>
              {sending ? '메일 보내는 중...' : '확인 번호 받기'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <p className="text-sm text-gray-600">
              <span className="font-semibold text-gray-900 break-all">{email}</span>(으)로
              가입한 적이 있으면 확인 번호가 도착해요. 메일이 안 보이면 스팸함도 확인해 주세요.
            </p>

            <CodeInput value={code} onChange={setCode} onResend={() => sendResetCode(email)} />

            <div>
              <label htmlFor="new-password" className="text-sm font-semibold text-gray-700 block mb-1">
                새 비밀번호
              </label>
              <input
                id="new-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8자 이상"
                autoComplete="new-password"
                required
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="new-password-check" className="text-sm font-semibold text-gray-700 block mb-1">
                새 비밀번호 확인
              </label>
              <input
                id="new-password-check"
                type="password"
                value={passwordCheck}
                onChange={(e) => setPasswordCheck(e.target.value)}
                autoComplete="new-password"
                required
                className={inputClass}
              />
            </div>

            {errorBox}
            <button type="submit" disabled={sending} className={buttonClass}>
              {sending ? '저장 중...' : '비밀번호 바꾸기'}
            </button>
            <button
              type="button"
              onClick={() => { setError(''); setCodeSent(false) }}
              className="w-full text-sm text-gray-600 hover:underline"
            >
              이전으로
            </button>
          </form>
        )}

        <div className="mt-6 text-center text-sm text-gray-600">
          <Link to="/login" className="text-purple-700 hover:underline font-medium">
            로그인으로 돌아가기
          </Link>
        </div>
      </div>
    </main>
  )
}

export default ResetPasswordPage
