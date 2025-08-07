// Personal information step
export interface PersonalInfoStep {
  firstName: string
  lastName: string
  email: string
  country: string
  phone: string
  password: string
}

// Business information step
export interface BusinessInfoStep {
  businessName: string
  businessType: string
  industryCategory: string
  businessDescription?: string
  registrationNumber?: string
  taxId?: string
  website?: string
  businessPhone?: string
  businessEmail?: string
  stateProvince?: string
  city?: string
  businessAddress?: string
  postalCode?: string
}

// Complete signup request
export interface SignupRequest {
  personal: PersonalInfoStep
  business: BusinessInfoStep
  signupSource?: string
  referralCode?: string
  marketingCampaign?: string
}

// Signup response
export interface SignupResponse {
  success: boolean
  message: string
  organizationId?: string
  userId?: string
  verificationEmailSent?: boolean
  error?: string
}

// Step completion tracking
export interface SignupProgress {
  step: 'personal' | 'business' | 'verification' | 'complete'
  personalCompleted: boolean
  businessCompleted: boolean
  emailVerificationSent: boolean
  organizationId?: string
  userId?: string
}

// Country option for dropdown
export interface CountryOption {
  code: string
  name: string
  flag: string
  dialCode: string
}

// Business type options
export const BUSINESS_TYPES = [
  'sole_proprietorship',
  'partnership', 
  'corporation',
  'llc',
  'other'
] as const

// Industry categories
export const INDUSTRY_CATEGORIES = [
  'fintech',
  'e-commerce',
  'healthcare',
  'education',
  'real_estate',
  'gaming',
  'travel',
  'cryptocurrency',
  'other'
] as const

export type BusinessType = typeof BUSINESS_TYPES[number]
export type IndustryCategory = typeof INDUSTRY_CATEGORIES[number] 