export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export interface Location {
  lat: number;
  lng: number;
}

export interface UserProfile {
  uid: string;
  name: string;
  bloodGroup: BloodGroup;
  location: Location;
  lastDonationDate: string | null; // ISO string
  availabilityStatus: boolean;
  preferredPlace?: string;
  preferredTime?: string;
  language?: string;
  phoneNumber?: string;
  fcmToken?: string;
  donationHistory?: string[]; // Array of ISO dates
  address?: string;
}

export interface BloodRequest {
  id: string;
  requesterUid: string;
  requesterName: string;
  bloodGroup: BloodGroup;
  hospitalName: string;
  hospitalAddress?: string;
  location: Location;
  urgency: 'HIGH' | 'NORMAL';
  status: 'OPEN' | 'CLOSED' | 'FULFILLED';
  createdAt: any; // Firestore Timestamp
  acceptedBy: string[]; // Array of UIDs
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}
