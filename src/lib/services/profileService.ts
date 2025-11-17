// =====================================================
// PROFILE SERVICE FOR TRENDLYAI
// Complete Supabase integration for profile management
// =====================================================

import { getSupabase } from '../supabase'
import type { 
  UserProfile,
  ProfileMetrics,
  Track,
  Tool,
  ArsenalData,
  ReferralInfo,
  NextActionRecommendation,
  ServiceResponse,
  ProfileUpdateData
} from '../../types/profile'
// Avatar upload functionality will be handled by the auth context for now
// import { uploadImage, compressImage, deleteImage } from '../../../frontend/src/utils/supabaseStorage'

class ProfileService {
  private static getClient() {
    try {
      return getSupabase()
    } catch (error) {
      console.warn('Supabase client not available:', error)
      // Return mock client for deployment
      return null as any
    }
  }

  // =====================================================
  // PROFILE MANAGEMENT
  // =====================================================

  /**
   * Get user profile data
   */
  static async getUserProfile(userId: string): Promise<ServiceResponse<UserProfile>> {
    try {

      const { data, error } = await this.getClient()
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) {
        console.error('Error fetching user profile:', error)
        return { success: false, error: error.message }
      }

      if (!data) {
        return { 
          success: false, 
          error: 'Perfil não encontrado' 
        }
      }

      const profile: UserProfile = {
        ...data,
        // Ensure required fields with safe defaults
        level: (data as any).level || 'Explorador',
        total_tracks: (data as any).total_tracks || 0,
        completed_modules: (data as any).completed_modules || 0,
        streak_days: (data as any).streak_days || 0,
        referral_credits: (data as any).referral_credits || 0,
        created_at: new Date((data as any).created_at),
        updated_at: new Date((data as any).updated_at)
      } as any

      return { success: true, data: profile }

    } catch (error) {
      console.error('Profile fetch error:', error)
      return { 
        success: false, 
        error: 'Erro ao carregar perfil' 
      }
    }
  }

  /**
   * Update user profile data
   */
  static async updateProfile(userId: string, updates: ProfileUpdateData): Promise<ServiceResponse<UserProfile>> {
    try {

      // Clean the updates object
      const cleanUpdates = Object.fromEntries(
        Object.entries(updates).filter(([, value]) => value !== undefined && value !== null)
      )

      const { error } = await this.getClient()
        .from('profiles')
        .update({
          ...cleanUpdates,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select()
        .single()

      if (error) {
        console.error('Error updating profile:', error)
        return { success: false, error: error.message }
      }

      const profileResponse = await this.getUserProfile(userId)
      if (profileResponse.success && profileResponse.data) {
        return { success: true, data: profileResponse.data }
      }

      return {
        success: false,
        error: profileResponse.error || 'Erro ao atualizar perfil'
      }

    } catch (error) {
      console.error('Profile update error:', error)
      return { 
        success: false, 
        error: 'Erro ao atualizar perfil' 
      }
    }
  }

  /**
   * Upload and update user avatar
   * Note: This method uses Supabase Storage directly
   */
  static async uploadAvatar(userId: string, file: File): Promise<ServiceResponse<string>> {
    try {
      const supabase = this.getClient()
      
      // Create file path
      const fileExt = file.name.split('.').pop()
      const filePath = `${userId}/avatar.${fileExt}`
      
      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true })

      if (uploadError) {
        console.error('Avatar upload error:', uploadError)
        return { success: false, error: uploadError.message }
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      // Update profile with new avatar URL
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          avatar_url: publicUrl,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select('avatar_url')
        .single()

      if (updateError) {
        console.error('Avatar URL update error:', updateError)
        return { success: false, error: updateError.message }
      }

      return { success: true, data: publicUrl }

    } catch (error) {
      console.error('Avatar upload service error:', error)
      return { 
        success: false, 
        error: 'Erro ao fazer upload do avatar' 
      }
    }
  }

  // =====================================================
  // PROFILE METRICS
  // =====================================================

  /**
   * Get user profile metrics
   */
  static async getProfileMetrics(userId: string): Promise<ServiceResponse<ProfileMetrics>> {
    try {

      const client = this.getClient()

      const [
        tracksResult,
        modulesResult,
        activeTracksResult,
        toolsResult,
        streakRpc
      ] = await Promise.all([
        // Total tracks user has access to
        client
          .from('user_tracks')
          .select('id')
          .eq('user_id', userId),

        // Completed modules
        client
          .from('user_module_progress')
          .select('id')
          .eq('user_id', userId)
          .eq('is_completed', true),

        // Active tracks (in progress)
        client
          .from('user_tracks')
          .select('id')
          .eq('user_id', userId)
          .gt('progress_percentage', 0)
          .lt('progress_percentage', 100),

        // Favorite tools
        client
          .from('user_tools')
          .select('id')
          .eq('user_id', userId)
          .eq('is_favorite', true),

        // Streak days via RPC
        client.rpc('get_user_streak_days', { p_user_id: userId })
      ])

      if (streakRpc.error) {
        console.error('Streak RPC error:', streakRpc.error)
      }

      const streakDays = streakRpc.data ?? 0

      const metrics: ProfileMetrics = {
        total_tracks: tracksResult.data?.length || 0,
        completed_modules: modulesResult.data?.length || 0,
        streak_days: Number(streakDays) || 0,
        active_tracks: activeTracksResult.data?.length || 0,
        favorite_tools: toolsResult.data?.length || 0
      }

      return { success: true, data: metrics }

    } catch (error) {
      console.error('Profile metrics error:', error)
      return { 
        success: false, 
        error: 'Erro ao carregar métricas do perfil' 
      }
    }
  }

  // =====================================================
  // ARSENAL DATA (TRACKS & TOOLS)
  // =====================================================

  /**
   * Get user arsenal data (tracks and tools)
   */
  static async getArsenalData(userId: string): Promise<ServiceResponse<ArsenalData>> {
    try {

      const [tracksResult, toolsResult] = await Promise.all([
        // User saved tracks
        this.getClient()
          .from('user_tracks')
          .select(`
            *,
            tracks!inner(*)
          `)
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),

        // User favorite tools
        this.getClient()
          .from('user_tools')
          .select(`
            *,
            tools!inner(*)
          `)
          .eq('user_id', userId)
          .eq('is_favorite', true)
          .order('created_at', { ascending: false })
      ])

      if (tracksResult.error) {
        console.error('Error fetching user tracks:', tracksResult.error)
        return { success: false, error: tracksResult.error.message }
      }

      if (toolsResult.error) {
        console.error('Error fetching user tools:', toolsResult.error)
        return { success: false, error: toolsResult.error.message }
      }

      const tracks: Track[] = tracksResult.data?.map((item: any) => ({
        id: item.tracks.id,
        title: item.tracks.title,
        description: item.tracks.description,
        category: item.tracks.category,
        progress: item.progress_percentage || 0,
        backgroundImage: item.tracks.cover_image || 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&q=80',
        created_at: new Date(item.tracks.created_at),
        updated_at: new Date(item.tracks.updated_at)
      })) || []

      const tools: Tool[] = toolsResult.data?.map((item: any) => ({
        id: item.tools.id,
        name: item.tools.title,
        description: item.tools.description,
        category: item.tools.category,
        icon: item.tools.icon,
        is_favorite: true,
        usage_count: item.usage_count || 0,
        created_at: new Date(item.tools.created_at)
      })) || []

      const arsenalData: ArsenalData = { tracks, tools }

      return { success: true, data: arsenalData }

    } catch (error) {
      console.error('Arsenal data fetch error:', error)
      return { 
        success: false, 
        error: 'Erro ao carregar dados do arsenal' 
      }
    }
  }

  // =====================================================
  // REFERRAL SYSTEM
  // =====================================================

  /**
   * Get user referral information
   */
  static async getReferralInfo(userId: string): Promise<ServiceResponse<ReferralInfo>> {
    try {

      const { data, error } = await this.getClient()
        .from('user_referrals')
        .select('*')
        .eq('user_id', userId)
        .single()

      if (error && error.code !== 'PGRST116') { // Not found error is acceptable
        console.error('Error fetching referral info:', error)
        return { success: false, error: error.message }
      }

      // If no referral record exists, create one with default values
      if (!data) {
        const referralCode = await this.generateReferralCode(userId)
        
        if (!referralCode.success) {
          return { success: false, error: referralCode.error }
        }

        const referralInfo: ReferralInfo = {
          referral_code: referralCode.data!,
          total_credits: 0,
          total_referrals: 0,
          pending_credits: 0,
          affiliate_earnings: 0,
          is_affiliate_eligible: false
        }

        return { success: true, data: referralInfo }
      }

      const referralInfo: ReferralInfo = {
        referral_code: data.referral_code,
        total_credits: data.total_credits || 0,
        total_referrals: data.total_referrals || 0,
        pending_credits: data.pending_credits || 0,
        affiliate_earnings: data.affiliate_earnings || 0,
        is_affiliate_eligible: data.is_affiliate_eligible || false
      }

      return { success: true, data: referralInfo }

    } catch (error) {
      console.error('Referral info fetch error:', error)
      return { 
        success: false, 
        error: 'Erro ao carregar informações de indicação' 
      }
    }
  }

  /**
   * Generate referral code for user
   */
  static async generateReferralCode(userId: string): Promise<ServiceResponse<string>> {
    try {

      // Get user profile to generate code based on username or name
      const { data: profile } = await this.getClient()
        .from('profiles')
        .select('display_name, username')
        .eq('id', userId)
        .single()

      // Generate referral code
      const baseName = (profile?.username || profile?.display_name || 'user')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .substring(0, 8)
      
      const randomSuffix = Math.random().toString(36).substring(2, 6)
      let referralCode = `${baseName}${randomSuffix}`

      // Check if code already exists, if so, generate another
      let attempts = 0
      while (attempts < 5) {
        const { data: existing } = await this.getClient()
          .from('user_referrals')
          .select('referral_code')
          .eq('referral_code', referralCode)
          .single()

        if (!existing) break

        referralCode = `${baseName}${Math.random().toString(36).substring(2, 6)}`
        attempts++
      }

      // Insert referral record
      const { error } = await this.getClient()
        .from('user_referrals')
        .insert([{
          user_id: userId,
          referral_code: referralCode,
          total_credits: 0,
          total_referrals: 0,
          pending_credits: 0,
          affiliate_earnings: 0,
          is_affiliate_eligible: false
        }])

      if (error) {
        console.error('Error creating referral code:', error)
        return { success: false, error: error.message }
      }

      return { success: true, data: referralCode }

    } catch (error) {
      console.error('Referral code generation error:', error)
      return { 
        success: false, 
        error: 'Erro ao gerar código de indicação' 
      }
    }
  }

  // =====================================================
  // RECOMMENDATIONS
  // =====================================================

  /**
   * Get next action recommendation for user
   */
  static async getNextActionRecommendation(userId: string): Promise<ServiceResponse<NextActionRecommendation>> {
    try {
      const client = this.getClient()

      const { data, error } = await client.rpc('get_next_action_recommendation', {
        p_user_id: userId
      })

      if (error) {
        console.error('Next action recommendation error:', error)
        return {
          success: false,
          error: error.message || 'Erro ao carregar recomendação'
        }
      }

      if (!data) {
        return {
          success: true,
          data: {
            id: userId,
            title: 'Explore novas trilhas',
            description: 'Você ainda não iniciou nenhuma trilha ou concluiu todas. Explore nossa biblioteca e escolha o próximo passo da sua jornada.',
            action_text: 'Explorar trilhas',
            action_url: '/tracks',
            priority: 'medium',
            category: 'discovery',
            created_at: new Date()
          }
        }
      }

      const recommendation: NextActionRecommendation = {
        id: data.id || data.module_id || data.track_id,
        title: data.title || 'Continuar sua jornada',
        description: data.description || 'Retome sua trilha favorita e avance para o próximo módulo.',
        action_text: data.action_text || 'Continuar trilha',
        action_url: data.action_url || `/tracks/${data.track_id}`,
        priority: (data.priority || 'high') as 'low' | 'medium' | 'high',
        category: data.category || 'learning-progression',
        created_at: data.created_at ? new Date(data.created_at) : new Date()
      }

      return { success: true, data: recommendation }

    } catch (error) {
      console.error('Next action recommendation error:', error)
      return { 
        success: false, 
        error: 'Erro ao carregar recomendação' 
      }
    }
  }

  // =====================================================
  // PROFILE INITIALIZATION
  // =====================================================

  /**
   * Initialize profile for new user
   */
  static async initializeProfile(userId: string, initialData?: Partial<UserProfile>): Promise<ServiceResponse<UserProfile>> {
    try {

      const defaultProfile = {
        id: userId,
        display_name: '',
        bio: '',
        level: 'Explorador' as const,
        total_tracks: 0,
        completed_modules: 0,
        streak_days: 0,
        referral_credits: 0,
        ...initialData
      }

      const { data, error } = await this.getClient()
        .from('profiles')
        .insert([defaultProfile])
        .select()
        .single()

      if (error) {
        console.error('Error initializing profile:', error)
        return { success: false, error: error.message }
      }

      const profile: UserProfile = {
        ...data,
        created_at: new Date(data.created_at),
        updated_at: new Date(data.updated_at)
      }

      return { success: true, data: profile }

    } catch (error) {
      console.error('Profile initialization error:', error)
      return { 
        success: false, 
        error: 'Erro ao inicializar perfil' 
      }
    }
  }

  // =====================================================
  // UTILITY METHODS
  // =====================================================

  /**
   * Get profile completion percentage
   */
  static async getProfileCompletion(userId: string): Promise<ServiceResponse<number>> {
    try {
      const profileResult = await this.getUserProfile(userId)
      
      if (!profileResult.success || !profileResult.data) {
        return { success: false, error: 'Perfil não encontrado' }
      }

      const profile = profileResult.data
      let completionScore = 0

      // Check each field
      if (profile.display_name?.trim()) completionScore += 25
      if (profile.bio?.trim()) completionScore += 25
      if (profile.avatar_url) completionScore += 25
      if (profile.level !== 'Explorador') completionScore += 25

      return { success: true, data: completionScore }

    } catch (error) {
      console.error('Profile completion calculation error:', error)
      return { 
        success: false, 
        error: 'Erro ao calcular completude do perfil' 
      }
    }
  }

  /**
   * Delete user profile and associated data
   */
  static async deleteProfile(userId: string): Promise<ServiceResponse> {
    try {

      // Get profile to delete avatar
      const { data: profile } = await this.getClient()
        .from('profiles')
        .select('avatar_url')
        .eq('id', userId)
        .single()

      // Delete avatar from storage
      if (profile?.avatar_url) {
        try {
          const supabase = this.getClient()
          const avatarPath = profile.avatar_url.split('/').pop()
          if (avatarPath) {
            await supabase.storage
              .from('avatars')
              .remove([`${userId}/${avatarPath}`])
          }
        } catch (error) {
          console.error('Error deleting avatar:', error)
          // Don't fail the profile deletion if avatar deletion fails
        }
      }

      // Delete profile record
      const { error } = await this.getClient()
        .from('profiles')
        .delete()
        .eq('id', userId)

      if (error) {
        console.error('Error deleting profile:', error)
        return { success: false, error: error.message }
      }

      return { success: true }

    } catch (error) {
      console.error('Profile deletion error:', error)
      return { 
        success: false, 
        error: 'Erro ao deletar perfil' 
      }
    }
  }
}

export default ProfileService
