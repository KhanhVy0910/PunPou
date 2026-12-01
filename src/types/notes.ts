export interface UserNote {
  id: string;
  user_id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export type NoteSaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error';
