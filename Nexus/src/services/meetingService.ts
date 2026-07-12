// Wraps every backend call related to meetings and the user list.
// Keeping these in one place means MeetingsPage.tsx stays focused on UI only.

const API_URL = import.meta.env.VITE_API_URL;
const TOKEN_STORAGE_KEY = 'business_nexus_token';

function getAuthHeaders() {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export interface Meeting {
  id: string;
  requester_id: string;
  recipient_id: string;
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  created_at: string;
}

export interface OtherUser {
  id: string;
  name: string;
  email: string;
  role: 'entrepreneur' | 'investor';
  bio: string;
  avatarUrl: string;
}

// Small helper so every function below throws a readable error message
// pulled from the backend's JSON response, instead of a generic fetch error.
async function handleResponse(res: Response) {
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  return data;
}

export async function fetchOtherUsers(): Promise<OtherUser[]> {
  const res = await fetch(`${API_URL}/users`, { headers: getAuthHeaders() });
  return handleResponse(res);
}

export async function fetchMyMeetings(): Promise<Meeting[]> {
  const res = await fetch(`${API_URL}/meetings`, { headers: getAuthHeaders() });
  return handleResponse(res);
}

export async function scheduleMeeting(payload: {
  recipientId: string;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
}): Promise<Meeting> {
  const res = await fetch(`${API_URL}/meetings`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function acceptMeeting(id: string): Promise<Meeting> {
  const res = await fetch(`${API_URL}/meetings/${id}/accept`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
  });
  return handleResponse(res);
}

export async function rejectMeeting(id: string): Promise<Meeting> {
  const res = await fetch(`${API_URL}/meetings/${id}/reject`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
  });
  return handleResponse(res);
}

export async function cancelMeeting(id: string): Promise<Meeting> {
  const res = await fetch(`${API_URL}/meetings/${id}/cancel`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
  });
  return handleResponse(res);
}