export type MeetingRow = {
  id: string;
  room_name: string;
  title: string;
  host_name: string;
  scheduled_at: string | null;
  status: string;
  max_participants: number;
  is_public: boolean;
  created_at: string;
};

type CountRow = { count: number };

export type MeetingWithCounts = MeetingRow & {
  participants?: CountRow[];
  recordings?: CountRow[];
};

export function mapMeeting(row: MeetingRow) {
  return {
    id: row.id,
    roomName: row.room_name,
    title: row.title,
    hostName: row.host_name,
    scheduledAt: row.scheduled_at,
    status: row.status,
    maxParticipants: row.max_participants,
    isPublic: row.is_public,
    createdAt: row.created_at,
  };
}

export function mapMeetingWithCounts(row: MeetingWithCounts) {
  return {
    ...mapMeeting(row),
    _count: {
      participants: row.participants?.[0]?.count ?? 0,
      recordings: row.recordings?.[0]?.count ?? 0,
    },
  };
}
