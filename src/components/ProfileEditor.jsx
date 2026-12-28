import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { changePassword, deleteAccount } from '../utils/auth'
import { useUser } from '../context/user'

function ProfileEditor() {
  const navigate = useNavigate()
  const { user, rename } = useUser()

  const [name, setName] = useState(user.name)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState({ type: '', text: '' })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage({ type: '', text: '' })

    const newName = name.trim()
    if (!newName) {
      setMessage({ type: 'error', text: '이름을 입력해 주세요.' })
      return
    }
    if (newPassword && newPassword.length < 8) {
      setMessage({ type: 'error', text: '새 비밀번호는 8자 이상이어야 합니다.' })
      return
    }

    setSaving(true)
    try {
      if (newPassword) await changePassword(user.email, currentPassword, newPassword)
      if (newName !== user.name) await rename(newName)
      setMessage({ type: 'success', text: '정보가 수정되었습니다.' })
      setCurrentPassword('')
      setNewPassword('')
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('정말 회원 탈퇴하시겠어요?\n북마크·후기·신청 현황·제보·채팅이 모두 삭제됩니다.')) return
    if (!confirm('한 번 더 확인합니다. 정말 탈퇴하시겠어요?')) return

    try {
      await deleteAccount()
      alert('회원 탈퇴가 완료되었습니다.')
      navigate('/')
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4">내 정보 수정</h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-sm font-semibold text-gray-700 block mb-1">
            이메일
          </label>
          <input
            type="email"
            value={user.email}
            disabled
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-500"
          />
        </div>

        <div>
          <label className="text-sm font-semibold text-gray-700 block mb-1">
            이름
          </label>
          <input
            type="text"
            value={name}
            maxLength={20}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
          />
        </div>

        <div className="pt-2 border-t border-gray-100">
          <p className="text-xs text-gray-500 mb-2">비밀번호를 바꾸려면 아래 두 칸을 채우세요.</p>
          
          <label className="text-sm font-semibold text-gray-700 block mb-1">
            현재 비밀번호
          </label>
          <input
            type="password"
            value={currentPassword}
            autoComplete="current-password"
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="현재 비밀번호 입력"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 mb-3"
          />

          <label className="text-sm font-semibold text-gray-700 block mb-1">
            새 비밀번호
          </label>
          <input
            type="password"
            value={newPassword}
            autoComplete="new-password"
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="새 비밀번호 입력 (8자 이상)"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
          />
        </div>

        {message.text && (
          <div className={
            message.type === 'success'
              ? 'text-sm text-green-700 bg-green-50 rounded p-2'
              : 'text-sm text-red-600 bg-red-50 rounded p-2'
          }>
            {message.text}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-purple-700 text-white py-2 rounded-lg hover:bg-purple-800 font-medium disabled:opacity-50"
        >
          {saving ? '저장 중...' : '저장'}
        </button>
      </form>

      {/* 위험 구역: 회원 탈퇴 */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        <h3 className="text-sm font-semibold text-red-600 mb-2">위험 구역</h3>
        <p className="text-xs text-gray-500 mb-3">
          회원 탈퇴 시 모든 데이터(북마크·후기·신청 현황·제보·채팅)가 영구 삭제됩니다.
        </p>
        <button
          onClick={handleDelete}
          className="w-full border border-red-300 text-red-600 py-2 rounded-lg hover:bg-red-50 font-medium text-sm"
        >
          회원 탈퇴
        </button>
      </div>
    </div>
  )
}

export default ProfileEditor