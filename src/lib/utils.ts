import { auth } from './firebase';
import { FirestoreErrorInfo, OperationType } from '../types';

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
}

function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}

export function isEligibleToDonate(lastDonationDate: string | null): boolean {
  if (!lastDonationDate) return true;
  const lastDate = new Date(lastDonationDate);
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  return lastDate <= ninetyDaysAgo;
}

export function getCooldownInfo(lastDonationDate: string | null) {
  if (!lastDonationDate) return { isEligible: true, remainingDays: 0, percentage: 100 };
  
  const lastDate = new Date(lastDonationDate);
  const now = new Date();
  const diffTime = now.getTime() - lastDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays >= 90) return { isEligible: true, remainingDays: 0, percentage: 100 };
  
  const remainingDays = 90 - diffDays;
  const percentage = Math.floor((diffDays / 90) * 100);
  
  return { isEligible: false, remainingDays, percentage };
}

export const MAPS_API_KEY = process.env.GOOGLE_MAPS_PLATFORM_KEY || '';
export const IS_MAPS_VALID = !!(MAPS_API_KEY && 
  MAPS_API_KEY.length > 20 && 
  MAPS_API_KEY.startsWith('AIza') &&
  MAPS_API_KEY !== 'YOUR_API_KEY');
