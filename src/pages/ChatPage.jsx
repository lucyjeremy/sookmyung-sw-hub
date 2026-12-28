import { useState, useEffect, useRef } from 'react'
import { useUser } from '../context/user'
import {
  startChat, getMyRooms, getRoomMessages, sendMessage, deleteRoom
} from '../utils/chat'

const REFRESH_MS = 3000

function ChatPage() {
  const { user } = useUser()
  const [rooms, setRooms] = useState([])
  const [selectedRoomId, setSelectedRoomId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [showNewChat, setShowNewChat] = useState(false)
  const [otherEmail, setOtherEmail] = useState('')
  const messagesEndRef = useRef(null)

  const selectedRoom = rooms.find(r => r.id === selectedRoomId)

  // 채팅방 목록과 메시지를 3초마다 새로 불러옴 (상대가 보낸 메시지, 상대가 만든 방 받기)
  useEffect(() => {
    let ignore = false
    const refresh = async () => {
      if (document.hidden) return  // 다른 탭을 보고 있으면 쉬어 감
      try {
        const [newRooms, newMessages] = await Promise.all([
          getMyRooms(user.id),
          selectedRoomId ? getRoomMessages(selectedRoomId) : [],
        ])
        if (ignore) return
        setRooms(newRooms)
        setMessages(newMessages)
        setError('')
      } catch (err) {
        if (!ignore) setError(err.message)
      }
    }
    refresh()
    const interval = setInterval(refresh, REFRESH_MS)
    return () => {
      ignore = true
      clearInterval(interval)
    }
  }, [user.id, selectedRoomId])

  // 새 메시지가 오면 맨 아래로 스크롤
  const lastMessageId = messages.at(-1)?.id
  useEffect(() => {
    if (lastMessageId) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [lastMessageId])

  const selectRoom = (roomId) => {
    if (roomId === selectedRoomId) return
    setMessages([])
    setSelectedRoomId(roomId)
  }

  const handleStartChat = async (e) => {
    e.preventDefault()
    if (!otherEmail.trim()) return
    try {
      const roomId = await startChat(otherEmail)
      setRooms(await getMyRooms(user.id))
      selectRoom(roomId)
      setShowNewChat(false)
      setOtherEmail('')
    } catch (err) {
      alert(err.message)
    }
  }

  const handleSend = async (e) => {
    e.preventDefault()
    if (!input.trim() || !selectedRoomId || sending) return
    setSending(true)
    try {
      await sendMessage(selectedRoomId, input.trim())
      setInput('')
      setMessages(await getRoomMessages(selectedRoomId))
    } catch (err) {
      alert(err.message)  // 보내지 못한 글은 입력칸에 그대로 남음
    } finally {
      setSending(false)
    }
  }

  const handleDelete = async (roomId) => {
    if (!confirm('채팅방을 삭제하시겠어요?\n상대방 화면에서도 대화가 사라집니다.')) return
    try {
      await deleteRoom(roomId)
      setRooms(prev => prev.filter(r => r.id !== roomId))
      if (selectedRoomId === roomId) selectRoom(null)
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <main className="max-w-7xl mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">채팅</h1>

      {error && (
        <div className="text-sm text-red-600 bg-red-50 rounded p-3 mb-4">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[600px]">
        {/* 채팅방 목록 */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-gray-100 flex justify-between items-center">
            <h2 className="font-bold text-gray-900">채팅방</h2>
            <button
              onClick={() => setShowNewChat(true)}
              className="text-sm bg-purple-700 text-white px-3 py-1 rounded hover:bg-purple-800"
            >
              + 새 채팅
            </button>
          </div>

          {showNewChat && (
            <form onSubmit={handleStartChat} className="p-3 bg-purple-50 space-y-2">
              <input
                type="email"
                value={otherEmail}
                onChange={(e) => setOtherEmail(e.target.value)}
                placeholder="상대방 이메일"
                className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
              />
              <div className="flex gap-2">
                <button type="submit" className="flex-1 text-xs bg-purple-700 text-white py-1 rounded">
                  시작
                </button>
                <button 
                  type="button" 
                  onClick={() => setShowNewChat(false)}
                  className="flex-1 text-xs bg-gray-200 text-gray-700 py-1 rounded"
                >
                  취소
                </button>
              </div>
            </form>
          )}

          <div className="flex-1 overflow-y-auto">
            {rooms.length === 0 ? (
              <div className="p-4 text-center text-gray-500 text-sm">
                아직 채팅방이 없어요.
              </div>
            ) : (
              rooms.map(room => (
                <div
                  key={room.id}
                  onClick={() => selectRoom(room.id)}
                  className={
                    selectedRoomId === room.id
                      ? 'p-3 border-b border-gray-100 bg-purple-50 cursor-pointer'
                      : 'p-3 border-b border-gray-100 hover:bg-gray-50 cursor-pointer'
                  }
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-sm font-semibold text-gray-900">
                        {room.otherName}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {new Date(room.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(room.id) }}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 메시지 영역 */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col lg:col-span-2">
          {selectedRoom ? (
            <>
              <div className="p-4 border-b border-gray-100">
                <h2 className="font-bold text-gray-900">
                  {selectedRoom.otherName}
                </h2>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {messages.length === 0 ? (
                  <div className="text-center text-gray-500 text-sm py-8">
                    아직 메시지가 없어요. 첫 메시지를 보내보세요!
                  </div>
                ) : (
                  messages.map(msg => {
                    const isMine = msg.senderId === user.id
                    return (
                      <div
                        key={msg.id}
                        className={isMine ? 'flex justify-end' : 'flex justify-start'}
                      >
                        <div
                          className={
                            isMine
                              ? 'bg-purple-700 text-white rounded-lg px-3 py-2 max-w-xs'
                              : 'bg-gray-100 text-gray-800 rounded-lg px-3 py-2 max-w-xs'
                          }
                        >
                          <div className="text-sm whitespace-pre-wrap break-words">
                            {msg.content}
                          </div>
                          <div className={
                            isMine ? 'text-xs text-purple-200 mt-1' : 'text-xs text-gray-500 mt-1'
                          }>
                            {new Date(msg.createdAt).toLocaleTimeString([], { 
                              hour: '2-digit', minute: '2-digit' 
                            })}
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSend} className="p-3 border-t border-gray-100 flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={1000}
                  placeholder="메시지 입력..."
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="bg-purple-700 text-white px-4 rounded-lg hover:bg-purple-800 text-sm disabled:opacity-50"
                >
                  전송
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
              왼쪽에서 채팅방을 선택하거나 새 채팅을 시작하세요.
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

export default ChatPage