'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, XCircle, Loader } from 'lucide-react'
import { useProfile } from '../../hooks/useProfile'
import { useAuth } from '../../contexts/AuthContext'
import Header from '../../components/layout/Header'
import BackgroundOverlay from '../../components/common/BackgroundOverlay'
import ProfileHeader from '../../components/profile/ProfileHeader'
import NextActionCard from '../../components/profile/NextActionCard'
import ArsenalSection from '../../components/profile/ArsenalSection'
import ReferralSection from '../../components/profile/ReferralSection'
import type { ArsenalTab, ReferralTab } from '../../types/profile'
import { useBackground } from '../../contexts/BackgroundContext'

// Background comes from user preferences via BackgroundContext

export default function ProfileContent() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const {
    profile,
    metrics,
    nextAction,
    arsenalData,
    referralInfo,
    isLoading: profileLoading,
    isUploading: profileUploading,
    isSaving: profileSaving,
    error: profileError,
    clearError,
    editingField,
    setEditingField,
    saveField,
    uploadAvatar,
    refetch
  } = useProfile()
  const { currentBackground } = useBackground()

  // UI state
  const [activeArsenalTab, setActiveArsenalTab] = useState<ArsenalTab>('trails')
  const [activeReferralTab, setActiveReferralTab] = useState<ReferralTab>('credits')
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  
  const shouldRefetchRef = useRef(false)

  // Redirect if not authenticated
  useEffect(() => {
    const isE2E = typeof window !== 'undefined' && (window as any).__E2E_TEST__ === true
    if (!isE2E && !authLoading && !user) {
      router.push('/login')
    }
  }, [user, authLoading, router])

  // Handle profile hook errors
  useEffect(() => {
    if (!profileError) return

    setErrorMessage(profileError)
    const timeout = setTimeout(() => {
      setErrorMessage('')
      clearError()
    }, 5000)

    return () => clearTimeout(timeout)
  }, [profileError, clearError])

  useEffect(() => {
    const markDirty = () => {
      shouldRefetchRef.current = true
    }

    const handleFocus = () => {
      if (!shouldRefetchRef.current) return
      shouldRefetchRef.current = false
      void refetch()
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        shouldRefetchRef.current = true
      } else if (document.visibilityState === 'visible' && shouldRefetchRef.current) {
        shouldRefetchRef.current = false
        void refetch()
      }
    }

    window.addEventListener('blur', markDirty)
    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      window.removeEventListener('blur', markDirty)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [refetch])

  // Show loading state
  if (authLoading || profileLoading || !user || !profile) {
    return (
      <div 
        className="min-h-screen flex items-center justify-center"
        style={{
          backgroundImage: `url("${currentBackground.value}?w=800&q=80")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}
      >
        <BackgroundOverlay />
        <div className="text-white text-center">
          <Loader className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p>Carregando perfil...</p>
        </div>
      </div>
    )
  }

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundImage: `url("${currentBackground.value}?w=1920&q=80")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed'
      }}
    >
      {/* Background overlay */}
      <BackgroundOverlay />

      {/* Header */}
      <Header />

      {/* Toast Messages */}
      {(successMessage || errorMessage) && (
        <div className="fixed top-6 right-6 z-50 space-y-3">
          {successMessage && (
            <div className="relative flex items-start gap-3 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 text-white shadow-lg shadow-black/30 backdrop-blur-xl">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-200">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="flex-1 text-sm leading-5 text-white/90">
                {successMessage}
              </div>
            </div>
          )}
          {errorMessage && (
            <div className="relative flex items-start gap-3 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 text-white shadow-lg shadow-black/30 backdrop-blur-xl">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-500/20 text-rose-200">
                <XCircle className="h-5 w-5" />
              </div>
              <div className="flex-1 text-sm leading-5 text-white/90">
                {errorMessage}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Content */}
      <div className="relative z-10 pt-28 pb-24 sm:pt-32">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">

          {/* Profile Header */}
          <ProfileHeader
            profile={profile as any}
            metrics={metrics ?? undefined}
            editingField={editingField}
            onEditField={setEditingField}
            onSaveField={saveField}
            onAvatarUpload={uploadAvatar}
            isUploading={profileUploading}
            isSaving={profileSaving}
            className="mt-4 sm:mt-0"
          />

          {/* Next Action Card */}
          {nextAction && (
            <NextActionCard 
              recommendation={nextAction}
              onActionClick={() => {
                const target = nextAction.action_url ?? '/tracks'
                router.push(target)
              }}
            />
          )}

          {/* Arsenal */}
          <ArsenalSection
              arsenalData={arsenalData as any}
              activeTab={activeArsenalTab}
              onTabChange={setActiveArsenalTab}
              onTrackClick={(track) => router.push(`/tracks/${track.id}`)}
              onNavigateToTools={() => router.push('/tools')}
              isLoading={profileLoading}
            />

          {/* Convidar e Ganhar */}
          <ReferralSection
            referralInfo={referralInfo as any}
            activeTab={activeReferralTab}
            onTabChange={setActiveReferralTab}
            onCopyReferralLink={() => {
              setSuccessMessage('Código de referência copiado!')
              setTimeout(() => setSuccessMessage(''), 3000)
            }}
            onNavigateToAffiliate={() => console.log('Navigate to affiliate')}
          />
        </div>
      </div>
    </div>
  )
}
