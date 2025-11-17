'use client'

import { useState, useRef } from 'react'
import Image from 'next/image'
import {
  Camera,
  Edit2,
  Check,
  X,
  Loader,
  Navigation,
  Award,
  Flame
} from 'lucide-react'
import type { ProfileHeaderProps } from '../../types/profile'
import { PROFILE_LEVELS } from '../../types/profile'
import { cn } from '@/lib/utils'

export default function ProfileHeader({
  profile,
  metrics,
  editingField,
  onEditField,
  onSaveField,
  onAvatarUpload,
  isUploading,
  isSaving,
  className = ''
}: ProfileHeaderProps) {
  const [formData, setFormData] = useState({
    display_name: profile.display_name || '',
    bio: profile.bio || ''
  })
  const [originalData, setOriginalData] = useState({})
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  // =====================================================
  // AVATAR UPLOAD HANDLERS
  // =====================================================

  const handleAvatarClick = () => {
    if (!isUploading) {
      fileInputRef.current?.click()
    }
  }

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const success = await onAvatarUpload(file)
    if (success) {
      // Avatar upload success is handled by the parent component
    }
    
    // Clear the input so the same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // =====================================================
  // INLINE EDITING HANDLERS
  // =====================================================

  const handleFieldEdit = (field: string) => {
    setOriginalData({ ...formData })
    onEditField(field)
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSaveField = async (field: string) => {
    const value = formData[field as keyof typeof formData]
    if (value === originalData[field as keyof typeof originalData]) {
      onEditField(null)
      return
    }

    const success = await onSaveField(field, value)
    if (success) {
      onEditField(null)
    } else {
      // Revert changes on error
      setFormData(prev => ({ 
        ...prev, 
        [field]: originalData[field as keyof typeof originalData] 
      }))
    }
  }

  const handleCancelEdit = (field: string) => {
    setFormData(prev => ({ 
      ...prev, 
      [field]: originalData[field as keyof typeof originalData] 
    }))
    onEditField(null)
  }

  const handleKeyDown = (e: React.KeyboardEvent, field: string) => {
    if (e.key === 'Enter') {
      if (field === 'bio' && !e.ctrlKey) return // Allow newlines in bio unless Ctrl+Enter
      e.preventDefault()
      handleSaveField(field)
    } else if (e.key === 'Escape') {
      handleCancelEdit(field)
    }
  }

  // Get level info with safe fallback
  const levelKey = (profile.level as keyof typeof PROFILE_LEVELS) || 'Explorador'
  const levelInfo = PROFILE_LEVELS[levelKey]

  const activeTracks = metrics?.active_tracks ?? profile.total_tracks ?? 0
  const completedModules = metrics?.completed_modules ?? profile.completed_modules ?? 0
  const streakDays = metrics?.streak_days ?? profile.streak_days ?? 0

  return (
    <section
      className={cn(
        'flex flex-col items-center gap-8 text-center md:flex-row md:items-center md:text-left animate-entry',
        className
      )}
    >
      {/* Avatar */}
      <button 
        className="relative flex-shrink-0 group transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-105"
        onClick={handleAvatarClick}
        disabled={isUploading}
      >
        <div className="relative h-32 w-32 rounded-full border border-white/20 bg-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.35)]">
          <Image
            src={profile.avatar_url || 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=300&q=80'}
            alt="Avatar do usuário"
            fill
            sizes="128px"
            className="object-cover"
            priority
          />
        </div>
        
        {/* Avatar Overlay */}
        <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/0 transition-all duration-300 group-hover:bg-black/60">
          {isUploading ? (
            <Loader className="w-6 h-6 text-white animate-spin" />
          ) : (
            <Camera className="w-6 h-6 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          )}
        </div>
        
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarChange}
          disabled={isUploading}
          className="hidden"
        />
      </button>

      {/* Profile Info */}
      <div className="flex-grow w-full">
        {/* Editable Display Name */}
        <div className="mb-2 flex flex-col items-center md:items-start">
          {editingField === 'display_name' ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={formData.display_name}
                onChange={(e) => handleInputChange('display_name', e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, 'display_name')}
                className="bg-transparent border-b border-white/30 text-4xl font-semibold tracking-tight text-white/90 focus:border-white focus:outline-none md:text-5xl"
                autoFocus
                disabled={isSaving}
                placeholder="Digite seu nome"
              />
              <button
                onClick={() => handleSaveField('display_name')}
                disabled={isSaving}
                className="p-1 text-green-400 hover:text-green-300 disabled:opacity-50"
              >
                {isSaving ? <Loader className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              </button>
              <button
                onClick={() => handleCancelEdit('display_name')}
                disabled={isSaving}
                className="p-1 text-red-400 hover:text-red-300 disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="group flex items-center justify-center gap-2 md:justify-start">
              <h1 className="text-4xl font-semibold tracking-tight text-white md:text-5xl">
                {profile.display_name || 'Usuário'}
              </h1>
              <button
                onClick={() => handleFieldEdit('display_name')}
                className="rounded-full p-1 text-white/40 transition-all hover:text-white/80 group-hover:opacity-100 opacity-0"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Level */}
        <p className="mb-6 text-lg text-white/60">
          Nível Criativo: {levelInfo.name}
        </p>

        {/* Metrics Pills */}
        <div className="mb-6 flex flex-wrap items-center justify-center gap-3 md:justify-start">
          <MetricPill icon={<Navigation className="h-4 w-4" />}>
            {activeTracks} Trilhas Ativas
          </MetricPill>
          <MetricPill icon={<Award className="h-4 w-4" />}>
            {completedModules} Módulos Concluídos
          </MetricPill>
          <MetricPill icon={<Flame className="h-4 w-4" />}>
            Streak: {streakDays} Dias
          </MetricPill>
        </div>

        {/* Editable Bio */}
        <div className="mt-6">
          {editingField === 'bio' ? (
            <div className="flex flex-col gap-2">
              <textarea
                value={formData.bio}
                onChange={(e) => handleInputChange('bio', e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, 'bio')}
                placeholder="Conte um pouco sobre você..."
                className="w-full resize-none rounded-2xl border border-white/10 bg-white/5 p-4 text-base text-white/80 focus:outline-none"
                rows={3}
                disabled={isSaving}
                autoFocus
              />
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleSaveField('bio')}
                  disabled={isSaving}
                  className="px-3 py-1 text-green-400 hover:text-green-300 disabled:opacity-50 text-sm flex items-center gap-1"
                >
                  {isSaving ? <Loader className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                  Salvar
                </button>
                <button
                  onClick={() => handleCancelEdit('bio')}
                  disabled={isSaving}
                  className="px-3 py-1 text-red-400 hover:text-red-300 disabled:opacity-50 text-sm flex items-center gap-1"
                >
                  <X className="w-3 h-3" />
                  Cancelar  
                </button>
                <span className="text-xs text-white/40 ml-auto">
                  Ctrl + Enter para salvar
                </span>
              </div>
            </div>
          ) : (
            <div className="group">
              <div className="flex items-start gap-3">
                <p className="flex-1 text-center text-base leading-relaxed text-white/70 md:max-w-2xl md:text-left">
                  {profile.bio || 'Adicione uma biografia para contar mais sobre você...'}
                </p>
                <button
                  onClick={() => handleFieldEdit('bio')}
                  className="flex-shrink-0 rounded-full p-1 text-white/40 transition-opacity hover:text-white/80 group-hover:opacity-100 opacity-0"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

    </section>
  )
}

function MetricPill({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/20">
      {icon}
      {children}
    </span>
  )
}
