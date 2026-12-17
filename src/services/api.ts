
import {
  getAuth,
  getIdToken,
} from '@react-native-firebase/auth';

const API_BASE_URL = 'http://10.0.2.2:5000';


// ------------------------------
// PROFILE API
// ------------------------------

interface BackendProfileResponse {
  success: boolean;
  message: string;
  user?: {
    uid: string;
    phoneNumber?: string;
  };
}

// Checks Firebase authentication with the backend
export const fetchMyProfile =
  async (): Promise<BackendProfileResponse> => {
    const user = getAuth().currentUser;

    if (!user) {
      throw new Error('No authenticated Firebase user found.');
    }

    const idToken = await getIdToken(user);

    const response = await fetch(`${API_BASE_URL}/api/me`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
    });

    const data =
      (await response.json()) as BackendProfileResponse;

    if (!response.ok) {
      throw new Error(data.message || 'Backend request failed.');
    }

    return data;
  };

// Actual user profile stored in MongoDB
export interface UserProfile {
  userId: string;
  fullName: string;
  phoneNumber: string;
}

export interface UserProfileResponse {
  success: boolean;
  message: string;
  user?: UserProfile;
}

// Fetch the logged-in user's MongoDB profile
export const fetchUserProfile =
  async (): Promise<UserProfileResponse> => {
    const user = getAuth().currentUser;

    if (!user) {
      throw new Error('No authenticated Firebase user found.');
    }

    const idToken = await getIdToken(user);

    const response = await fetch(`${API_BASE_URL}/api/users/me`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
    });

    const data =
      (await response.json()) as UserProfileResponse;

    // 404 means the user has not created a profile yet.
    if (response.status === 404) {
      return data;
    }

    if (!response.ok) {
      throw new Error(data.message || 'Unable to fetch user profile.');
    }

    return data;
  };

// Save the user's full name in MongoDB
export const saveUserProfile = async (
  fullName: string,
): Promise<UserProfileResponse> => {
  const user = getAuth().currentUser;

  if (!user) {
    throw new Error('No authenticated Firebase user found.');
  }

  const idToken = await getIdToken(user);

  const response = await fetch(`${API_BASE_URL}/api/users/me`, {
    method: 'PUT',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      fullName: fullName.trim(),
    }),
  });

  const data =
    (await response.json()) as UserProfileResponse;

  if (!response.ok) {
    throw new Error(data.message || 'Unable to save user profile.');
  }

  return data;
};


// ------------------------------
// CREW TYPES
// ------------------------------

export interface CrewMember {
  userId: string;
  role: 'admin' | 'member';
  joinedAt: string;
  fullName: string;
}

export interface Crew {
  _id: string;
  name: string;
  inviteCode: string;
  createdBy: string;
  members: CrewMember[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MyCrewsResponse {
  success: boolean;
  crews: Crew[];
}

// ------------------------------
// FETCH MY CREWS API
// ------------------------------

export const fetchMyCrews =
  async (): Promise<MyCrewsResponse> => {
    const user = getAuth().currentUser;

    if (!user) {
      throw new Error('Please sign in first.');
    }

    const idToken = await getIdToken(user);

    const response = await fetch(`${API_BASE_URL}/api/crews/my`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
    });

    const data = (await response.json()) as MyCrewsResponse & {
      message?: string;
    };

    if (!response.ok) {
      throw new Error(data.message || 'Unable to fetch your crews.');
    }

    return data;
  };

// ------------------------------
// JOIN CREW API
// ------------------------------

export interface JoinCrewResponse {
  success: boolean;
  message: string;
  crew?: {
    id: string;
    name: string;
    inviteCode: string;
    createdBy?: string;
    members?: CrewMember[];
  };
}

export const joinCrewAPI = async (
  inviteCode: string
): Promise<JoinCrewResponse> => {
  const user = getAuth().currentUser;

  if (!user) {
    throw new Error('Please sign in before joining a crew.');
  }

  const idToken = await getIdToken(user);

  const response = await fetch(`${API_BASE_URL}/api/crews/join`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      inviteCode: inviteCode.trim().toUpperCase(),
    }),
  });

  const data = (await response.json()) as JoinCrewResponse;

  if (!response.ok) {
    throw new Error(data.message || 'Could not join the crew.');
  }

  return data;
};


export interface GetCrewResponse {
  success: boolean;
  crew: Crew;
}

export const fetchCrewById = async (
  crewId: string,
): Promise<GetCrewResponse> => {
  const user = getAuth().currentUser;

  if (!user) {
    throw new Error('Please sign in first.');
  }

  const idToken = await getIdToken(user);

  const response = await fetch(
    `${API_BASE_URL}/api/crews/${crewId}`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
    },
  );

  const data = (await response.json()) as GetCrewResponse & {
    message?: string;
  };

  if (!response.ok) {
    throw new Error(data.message || 'Unable to retrieve crew details.');
  }

  return data;
};
