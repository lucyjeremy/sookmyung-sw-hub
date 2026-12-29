import { useState, useEffect } from 'react'

// 서버가 같은 이메일로는 1분에 한 번만 메일을 보냄
const WAIT_SECONDS = 60

// 메일로 받은 번호 입력칸과 다시 받기 버튼 (회원가입, 비밀번호 찾기에서 같이 씀)
function CodeInput({ value, onChange, onResend }) {
  const [wait, setWait] = useState(WAIT_SECONDS)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (wait === 0) return
    const timer = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  const handleResend = async () => {
    setWait(WAIT_SECONDS)
    setMessage('')
    try {
      await onResend()
      setMessage('다시 요청했어요. 가장 최근에 온 번호를 입력해 주세요.')
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <div>
      <label htmlFor="code" className="text-sm font-semibold text-gray-700 block mb-1">
        확인 번호
      </label>
      <input
        id="code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
        placeholder="메일로 받은 번호"
        autoFocus
        required
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
      />
      <div className="mt-2 text-xs text-gray-500">
        {wait > 0 ? (
          `${wait}초 뒤에 번호를 다시 받을 수 있어요.`
        ) : (
          <button type="button" onClick={handleResend} className="text-purple-700 hover:underline font-medium">
            번호 다시 받기
          </button>
        )}
      </div>
      {message && <p className="mt-1 text-xs text-gray-700">{message}</p>}
    </div>
  )
}

export default CodeInput
