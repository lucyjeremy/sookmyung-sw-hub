import { useState, useEffect, useRef } from 'react'
import { supabase } from '../api/supabase'
import { UserContext } from './user'
import { getName, checkAdmin, logout, updateName } from '../utils/auth'
import { getBookmarks, saveBookmark } from '../utils/bookmark'
import { getStatuses, saveStatus } from '../utils/application'
import { getReviews, addReview, updateReview, deleteReview } from '../utils/review'

// 카드마다 따로 요청하지 않도록, 로그인하면 내 데이터를 한 번에 불러옴
async function loadMyData(userId) {
  const [name, isAdmin, bookmarks, statuses, reviews] = await Promise.all([
    getName(userId),
    checkAdmin(userId),
    getBookmarks(userId),
    getStatuses(userId),
    getReviews(userId),
  ])
  return { userId, name, isAdmin, bookmarks, statuses, reviews }
}

const withBookmark = (data, activityId, on) => ({
  ...data,
  bookmarks: on
    ? [...data.bookmarks, activityId]
    : data.bookmarks.filter(id => id !== activityId),
})

const withStatus = (data, activityId, status) => {
  const statuses = { ...data.statuses }
  if (status) statuses[activityId] = status
  else delete statuses[activityId]
  return { ...data, statuses }
}

function UserProvider({ children }) {
  const [account, setAccount] = useState({ id: undefined, email: '' }) // id: undefined 확인 중, null 로그아웃
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [tryCount, setTryCount] = useState(0)
  const saving = useRef(new Set())

  // 로그인·로그아웃할 때, 그리고 새로고침 후 저장된 로그인을 확인했을 때 불림
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const id = session?.user.id ?? null
      setAccount({ id, email: session?.user.email ?? '' })
      if (!id) setData(null)
    })
    return () => subscription.unsubscribe()
  }, [])

  const userId = account.id

  useEffect(() => {
    if (!userId) return
    let ignore = false
    loadMyData(userId)
      .then(loaded => {
        if (ignore) return
        // 다른 기기에서 탈퇴한 계정이면 이 기기에서도 로그아웃
        if (loaded.name === null) return logout()
        setData(loaded)
        setError('')
      })
      .catch(err => {
        if (!ignore) setError(err.message)
      })
    return () => { ignore = true }
  }, [userId, tryCount])

  // checking 확인 중 / guest 로그아웃 / loading 불러오는 중 / ready 로그인 완료 / error 불러오기 실패
  let loginState = 'loading'
  if (userId === undefined) loginState = 'checking'
  else if (userId === null) loginState = 'guest'
  else if (data?.userId === userId) loginState = 'ready'
  else if (error) loginState = 'error'

  // 화면을 먼저 바꾸고 서버에 저장. 저장에 실패하면 원래대로 되돌림
  // 저장이 끝나기 전에 같은 버튼을 또 누르면 무시 (순서가 뒤바뀌지 않게)
  const saveFirstOnScreen = async (key, { change, undo, save }) => {
    if (saving.current.has(key)) return
    saving.current.add(key)
    setData(change)
    try {
      await save()
    } catch (err) {
      setData(prev => prev && undo(prev))
      throw err
    } finally {
      saving.current.delete(key)
    }
  }

  const value = {
    loginState,
    error,
    user: loginState === 'ready' ? { id: userId, email: account.email, name: data.name } : null,
    isAdmin: loginState === 'ready' && data.isAdmin,
    bookmarks: data?.bookmarks ?? [],
    statuses: data?.statuses ?? {},
    reviews: data?.reviews ?? [],

    retry: () => {
      setError('')
      setTryCount(count => count + 1)
    },

    rename: async (name) => {
      await updateName(userId, name)
      setData(prev => ({ ...prev, name }))
    },

    toggleBookmark: (activityId) => {
      const on = !data.bookmarks.includes(activityId)
      return saveFirstOnScreen(`bookmark-${activityId}`, {
        change: prev => withBookmark(prev, activityId, on),
        undo: prev => withBookmark(prev, activityId, !on),
        save: () => saveBookmark(userId, activityId, on),
      })
    },

    // 이미 같은 상태면 해제
    toggleStatus: (activityId, clicked) => {
      const before = data.statuses[activityId] ?? null
      const after = before === clicked ? null : clicked
      return saveFirstOnScreen(`status-${activityId}`, {
        change: prev => withStatus(prev, activityId, after),
        undo: prev => withStatus(prev, activityId, before),
        save: () => saveStatus(userId, activityId, after),
      })
    },

    addReview: async (activity, content, rating) => {
      const review = await addReview(activity.id, activity.title, content, rating)
      setData(prev => ({ ...prev, reviews: [...prev.reviews, review] }))
    },

    updateReview: async (reviewId, content, rating) => {
      const review = await updateReview(reviewId, content, rating)
      setData(prev => ({
        ...prev,
        reviews: prev.reviews.map(r => (r.id === reviewId ? review : r)),
      }))
    },

    deleteReview: async (reviewId) => {
      await deleteReview(reviewId)
      setData(prev => ({ ...prev, reviews: prev.reviews.filter(r => r.id !== reviewId) }))
    },
  }

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export default UserProvider
