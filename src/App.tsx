import { lazy } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from '@/app/AppShell'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { SignInPage } from '@/features/auth/SignInPage'
import { BoardPage } from '@/features/board/BoardPage'

const fleet = () => import('@/features/fleet/pages')
const DriversPage = lazy(() => fleet().then((m) => ({ default: m.DriversPage })))
const TrucksPage = lazy(() => fleet().then((m) => ({ default: m.TrucksPage })))
const TrailersPage = lazy(() => fleet().then((m) => ({ default: m.TrailersPage })))
const StaffPage = lazy(() => import('@/features/auth/StaffPage').then((m) => ({ default: m.StaffPage })))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 15_000, refetchInterval: 30_000, refetchOnWindowFocus: true, retry: 1 },
    mutations: { retry: false },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/sign-in" element={<SignInPage />} />
            <Route element={<RequireAuth />}>
              <Route element={<AppShell />}>
                <Route index element={<BoardPage />} />
                <Route path="drivers" element={<DriversPage />} />
                <Route path="trucks" element={<TrucksPage />} />
                <Route path="trailers" element={<TrailersPage />} />
                <Route path="staff" element={<StaffPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}
