'use client'
import { useRouter } from 'next/navigation'
import AdminDashboard from './AdminDashboard'
import { ViewType } from '../NavigationMenu'

export default function DashboardPage() {
  const router = useRouter()

  const handleNavigate = (view: ViewType) => {
    router.push(`/bookings_admin/${view}`)
  }

  return <AdminDashboard onNavigate={handleNavigate} />
}