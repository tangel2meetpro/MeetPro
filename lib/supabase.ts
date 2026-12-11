import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

type Relationship<
  ForeignKeyName extends string,
  Columns extends string[],
  ReferencedRelation extends string,
> = {
  foreignKeyName: ForeignKeyName;
  columns: Columns;
  isOneToOne: false;
  referencedRelation: ReferencedRelation;
  referencedColumns: ['id'];
};

type Table<
  Row,
  Insert,
  Relationships extends Record<string, unknown>[] = [],
> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: Relationships;
};

export type Database = {
  public: {
    Tables: {
      meetings: Table<
        {
          id: string;
          room_name: string;
          title: string;
          host_name: string;
          scheduled_at: string | null;
          status: string;
          max_participants: number;
          is_public: boolean;
          created_at: string;
        },
        {
          id?: string;
          room_name: string;
          title: string;
          host_name: string;
          scheduled_at?: string | null;
          status?: string;
          max_participants?: number;
          is_public?: boolean;
          created_at?: string;
        }
      >;
      participants: Table<
        {
          id: string;
          identity: string;
          display_name: string;
          role: string;
          joined_at: string;
          meeting_id: string;
        },
        {
          id?: string;
          identity: string;
          display_name: string;
          role?: string;
          joined_at?: string;
          meeting_id: string;
        },
        [Relationship<'participants_meeting_id_fkey', ['meeting_id'], 'meetings'>]
      >;
      messages: Table<
        {
          id: string;
          sender: string;
          body: string;
          created_at: string;
          meeting_id: string;
        },
        {
          id?: string;
          sender: string;
          body: string;
          created_at?: string;
          meeting_id: string;
        },
        [Relationship<'messages_meeting_id_fkey', ['meeting_id'], 'meetings'>]
      >;
      recordings: Table<
        {
          id: string;
          egress_id: string;
          status: string;
          file_url: string | null;
          started_at: string;
          stopped_at: string | null;
          meeting_id: string;
        },
        {
          id?: string;
          egress_id: string;
          status?: string;
          file_url?: string | null;
          started_at?: string;
          stopped_at?: string | null;
          meeting_id: string;
        },
        [Relationship<'recordings_meeting_id_fkey', ['meeting_id'], 'meetings'>]
      >;
      breakout_rooms: Table<
        {
          id: string;
          name: string;
          room_name: string;
          meeting_id: string;
        },
        {
          id?: string;
          name: string;
          room_name: string;
          meeting_id: string;
        },
        [Relationship<'breakout_rooms_meeting_id_fkey', ['meeting_id'], 'meetings'>]
      >;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

let adminClient: SupabaseClient<Database> | undefined;

export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY must be configured on the server.');
  }

  adminClient ??= createClient<Database>(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });

  return adminClient;
}
