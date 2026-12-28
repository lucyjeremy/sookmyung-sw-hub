import { createContext, useContext } from 'react'

export const UserContext = createContext(null)

// 로그인한 회원 정보와 북마크·신청 상태·후기를 꺼내 쓰는 훅
export const useUser = () => useContext(UserContext)
