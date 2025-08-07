export interface UserDataFields {
  firstname: boolean;
  middlename: boolean;
  lastname: boolean;
  email: boolean;
  dateOfBirth: boolean;
  address: boolean;
}

export interface GovernmentDataFields {
  bvn: boolean;
  ninAutomatic: boolean;
  ninManual: boolean;
  passport: boolean;
  driversLicense: boolean;
}

export interface VerificationFields {
  email: boolean;
  phone: boolean;
  livenessGesture: boolean;
  staticFaceMatch: boolean;
  [key: string]: boolean;
}

export interface VerificationData {
  personalInfo: {
    firstName?: string;
    middleName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    dateOfBirth?: string;
    address?: string;
  };
  documents: {
    [key: string]: File | string | null;
  };
  liveness?: {
    cameraEnabled?: boolean;
    capturedImage?: string;
    images?: Record<string, string>;
  };
  ninDetails?: {
    document_number?: string;
    date_of_birth?: string;
    gender?: string;
    full_name?: string;
  };
  passportDetails?: {
    passport_number?: string;
    date_of_birth?: string;
    gender?: string;
    full_name?: string;
  };
  driversLicenseDetails?: {
    license_number?: string;
    date_of_birth?: string;
    gender?: string;
    full_name?: string;
    issue_date?: string;
    expiry_date?: string;
  };
  bvnData?: {
    bvn: string;
    first_name: string;
    last_name: string;
    middle_name?: string;
    full_name: string;
    gender: string;
    date_of_birth: string;
    phone_number: string;
    phone_number_alt?: string;
  };
  verificationFields: VerificationFields;
}

export interface ApplicationSettings {
  topBarColor?: string;
  buttonColor?: string;
  customMessage?: string;
  showCustomMessage?: boolean;
  showTopBarColor?: boolean;
  showButtonColor?: boolean;
}

export interface VerificationSteps {
  user_data_enabled?: boolean;
  government_data_enabled?: boolean;
  liveness_active_enabled?: boolean;
  liveness_passive_enabled?: boolean;
  email_verification_enabled?: boolean;
  phone_verification_enabled?: boolean;
  address_verification_enabled?: boolean;
  document_verification_enabled?: boolean;
  face_match_enabled?: boolean;
  user_data_fields?: UserDataFields;
  government_data_fields?: GovernmentDataFields;
  verification_fields?: VerificationFields;
  application_settings?: ApplicationSettings;
}

export interface VerificationConfig {
  id: string;
  name: string;
  description: string;
  organization_id: string;
  verification_steps: VerificationSteps;
  required_documents: string[];
  optional_documents: string[];
  liveness_required: boolean;
  liveness_type: string;
  face_match_required: boolean;
  application_settings?: ApplicationSettings;
}

export interface AnalysisResults {
  nin_number?: string;
  full_name?: string;
  date_of_birth?: string;
  gender?: string;
  state_of_origin?: string;
  place_of_birth?: string;
  // Passport fields
  passport_number?: string;
  document_number?: string;
  nationality?: string;
  issue_date?: string;
  expiry_date?: string;
  place_of_birth_passport?: string;
  birth_date?: string;
  sex?: string;
  name?: string;
  given_names?: string;
  issuing_country?: string;
  confidence: number;
}

export interface CustomerResponse {
  success: boolean;
  customerId: string;
  sessionId: string;
  sessionToken: string;
  error?: string;
} 