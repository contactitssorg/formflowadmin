export interface UserStat {
  user_id: string;
  full_name: string | null;
  email: string | null;
  max_forms: number;
  max_submissions: number;
  is_admin: boolean;
  created_at: string;
  forms_used: number;
  submissions_used: number;
  storage_used: number;
  files_used: number;
}

export interface FormStat {
  form_id: string;
  title: string;
  slug: string;
  status: 'draft' | 'active' | 'archived';
  created_at: string;
  owner_name: string | null;
  owner_email: string | null;
  submissions_count: number;
  files_count: number;
}

export interface GrowthPoint {
  day: string;
  signups: number;
  submissions: number;
}

export interface FileRecord {
  id: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  drive_web_view_link: string;
  created_at: string;
  forms: { title: string; profiles: { email: string | null } | null } | null;
}
