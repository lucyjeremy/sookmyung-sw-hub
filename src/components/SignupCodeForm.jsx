import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import CodeInput from './CodeInput'
import { confirmSignup, resendSignupCode } from '../utils/auth'

// 회원가입 2단계: 메일로 받은 번호 입력
// 번호를 입력하지 않고 나갔다가 나중에 로그인할 때도 이 화면이 나옴
function SignupCodeForm({ account, onBack }) {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSending(true)
    try {
      await confirmSignup(account, code)
      navigate('/')
    } catch (err) {
      setError(err.message)
      setSending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm text-gray-600">
        <span className="font-semibold text-gray-900 break-all">{account.email}</span>(으)로
        확인 번호를 보냈어요. 메일이 안 보이면 스팸함도 확인해 주세요.
      </p>

      <CodeInput value={code} onChange={setCode} onResend={() => resendSignupCode(account.email)} />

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
        {sending ? '확인 중...' : '확인'}
      </button>
      <button
        type="button"
        onClick={onBack}
        className="w-full text-sm text-gray-600 hover:underline"
      >
        이전으로
      </button>
    </form>
  )
}

export default SignupCodeForm
