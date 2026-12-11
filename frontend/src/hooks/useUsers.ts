import { useQuery } from '@tanstack/react-query'
import { getUsers } from '../api/users.ts'

export function useUsers() {
  return useQuery({ queryKey: ['users'], queryFn: getUsers })
}