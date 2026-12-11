import { HomeOverview } from '../components/home/HomeOverview.tsx'
import { useCurrentUserInfo } from '../hooks/useCurrentUserInfo.ts'

export function HomePage() {
  const { user, isAdmin } = useCurrentUserInfo()
  return <HomeOverview userName={user?.name ?? null} isAdmin={isAdmin} />
}
