import React, { useState, useEffect, useCallback } from 'react';
import { User } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile, BloodGroup, OperationType } from '../types';
import { handleFirestoreError, isEligibleToDonate, IS_MAPS_VALID } from '../lib/utils';
import { MapPin, Calendar, Activity, CheckCircle, Shield, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { clsx } from 'clsx';
import { Map, AdvancedMarker, Pin, useMapsLibrary } from '@vis.gl/react-google-maps';

interface DonorRegistrationProps {
  user: User;
  profile: UserProfile | null;
  onUpdate: (profile: UserProfile) => void;
}

const BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function MapSelector({ location }: { location: { lat: number, lng: number } }) {
  const markerLib = useMapsLibrary('marker');

  return (
    <div className="w-full h-[300px] rounded-3xl overflow-hidden border border-slate-100 shadow-inner bg-slate-50 relative">
      {location.lat !== 0 && markerLib ? (
        <Map
          defaultCenter={location}
          center={location}
          defaultZoom={15}
          mapId="RAKTA_MAP_PRIMARY"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          gestureHandling={'greedy'}
          disableDefaultUI={true}
        >
          <AdvancedMarker position={location}>
            <Pin background="#ef4444" glyphColor="#ffffff" borderColor="#b91c1c" />
          </AdvancedMarker>
        </Map>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-3 bg-slate-50 border-2 border-dashed border-slate-200">
          <MapPin className="w-10 h-10 opacity-20" />
          <div className="text-center px-6">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] max-w-[200px] mb-2">
              {markerLib ? 'Update GPS to see Map' : 'Map Preview Unavailable'}
            </p>
            <p className="text-[9px] font-medium opacity-60">
              {markerLib ? 'Pick your exact location for precise alerts.' : 'Proceed using coordinates or address - billing required for live Map API.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function GeocodingSync({ address, onLocUpdate, isGeocoding, setIsGeocoding }: { address: string, onLocUpdate: (loc: any) => void, isGeocoding: boolean, setIsGeocoding: (v: boolean) => void }) {
  const geocodingLib = useMapsLibrary('geocoding');
  
  const handleSync = useCallback(() => {
    if (!address || !geocodingLib) return;
    setIsGeocoding(true);
    const geocoder = new geocodingLib.Geocoder();
    geocoder.geocode({ address }, (results, status) => {
      setIsGeocoding(false);
      if (status === 'OK' && results?.[0]) {
        const loc = results[0].geometry.location;
        onLocUpdate({ lat: loc.lat(), lng: loc.lng() });
        toast.success('Location synced with address');
      } else {
        toast.error('Could not find location for this address');
      }
    });
  }, [address, geocodingLib, onLocUpdate, setIsGeocoding]);

  return (
    <button
      type="button"
      onClick={handleSync}
      disabled={isGeocoding || !address}
      className="absolute right-3 top-3 p-2 bg-white rounded-lg shadow-sm text-slate-400 hover:text-red-600 disabled:opacity-50 transition-all"
      title="Find on Map"
    >
      <Search className={clsx("w-4 h-4", isGeocoding && "animate-spin")} />
    </button>
  );
}

export default function DonorRegistration({ user, profile, onUpdate }: DonorRegistrationProps) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: profile?.name || user.displayName || '',
    bloodGroup: profile?.bloodGroup || 'A+' as BloodGroup,
    location: profile?.location || { lat: 0, lng: 0 },
    lastDonationDate: profile?.lastDonationDate || '',
    availabilityStatus: profile?.availabilityStatus ?? true,
    phoneNumber: profile?.phoneNumber || '',
    preferredPlace: profile?.preferredPlace || '',
    preferredTime: profile?.preferredTime || '',
    language: profile?.language || 'en',
    address: profile?.address || '',
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || user.displayName || '',
        bloodGroup: profile.bloodGroup || 'A+',
        location: profile.location || { lat: 0, lng: 0 },
        lastDonationDate: profile.lastDonationDate || '',
        availabilityStatus: profile.availabilityStatus ?? true,
        phoneNumber: profile.phoneNumber || '',
        preferredPlace: profile.preferredPlace || '',
        preferredTime: profile.preferredTime || '',
        language: profile.language || 'en',
        address: profile.address || '',
      });
    }
  }, [profile, user.displayName]);

  const [locLoading, setLocLoading] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);

  const handleGetLocation = () => {
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setFormData(prev => ({
          ...prev,
          location: newLoc
        }));
        setLocLoading(false);
        toast.success('Location updated via GPS');
      },
      (err) => {
        console.error(err);
        setLocLoading(false);
        toast.error('Could not get GPS location. Please check your browser permissions.');
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.bloodGroup || !formData.location.lat) {
      toast.error('Please fill in all required fields and set your location.');
      return;
    }

    setLoading(true);
    try {
      const profileData: Partial<UserProfile> = {
        uid: user.uid,
        ...formData
      };
      
      await setDoc(doc(db, 'users', user.uid), profileData, { merge: true });
      onUpdate({ ...profile, ...profileData } as UserProfile);
      toast.success(profile ? 'Registry updated and synced' : 'Registration complete! Welcome aboard.');
      navigate('/');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    } finally {
      setLoading(false);
    }
  };

  const isEligible = isEligibleToDonate(formData.lastDonationDate);

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">
          {profile ? 'Edit Developer Profile' : 'Donor Registration'}
        </h2>
        <p className="text-slate-500 font-medium">{profile ? 'Update your information to stay active in the network.' : 'Join our mission to save lives. Complete your profile to start.'}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 md:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-black uppercase text-slate-400 tracking-wider">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 transition-all font-medium"
                placeholder="Ex. John Doe"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-xs font-black uppercase text-slate-400 tracking-wider">Blood Group</label>
              <select
                value={formData.bloodGroup}
                onChange={e => setFormData(p => ({ ...p, bloodGroup: e.target.value as BloodGroup }))}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 transition-all font-medium"
              >
                {BLOOD_GROUPS.map(bg => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black uppercase text-slate-400 tracking-wider">Contact Number (WhatsApp Preferred)</label>
            <input
              type="tel"
              value={formData.phoneNumber}
              onChange={e => setFormData(p => ({ ...p, phoneNumber: e.target.value }))}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 transition-all font-medium"
              placeholder="+91 XXXXX XXXXX"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-black uppercase text-slate-400 tracking-wider">Last Donation Date</label>
              <div className="relative">
                <input
                  type="date"
                  value={formData.lastDonationDate}
                  onChange={e => setFormData(p => ({ ...p, lastDonationDate: e.target.value }))}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 transition-all font-medium"
                />
                {!isEligible && (
                  <p className="mt-1 text-[10px] text-red-600 font-bold uppercase animate-pulse">
                    Cooldown active: 90 days required between donations
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-black uppercase text-slate-400 tracking-wider">Emergency Availability</label>
              <div className="flex items-center gap-4 py-3 px-4 bg-slate-50 rounded-xl border border-slate-100">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={formData.availabilityStatus}
                    onChange={e => setFormData(p => ({ ...p, availabilityStatus: e.target.checked }))}
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
                </label>
                <span className="text-sm font-bold text-slate-700">
                  {formData.availabilityStatus ? 'Active' : 'Temporarily Unavailable'}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-xs font-black uppercase text-slate-400 tracking-wider">Preferred Donation Details</label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={formData.preferredPlace}
                onChange={e => setFormData(p => ({ ...p, preferredPlace: e.target.value }))}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 transition-all font-medium text-sm"
                placeholder="Preferred Hospital/Place"
              />
              <input
                type="text"
                value={formData.preferredTime}
                onChange={e => setFormData(p => ({ ...p, preferredTime: e.target.value }))}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 transition-all font-medium text-sm"
                placeholder="Preferred Time (e.g. Evenings)"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black uppercase text-slate-400 tracking-wider">Interface Language</label>
            <select
              value={formData.language}
              onChange={e => setFormData(p => ({ ...p, language: e.target.value }))}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 transition-all font-medium"
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="kn">Kannada</option>
              <option value="te">Telugu</option>
              <option value="ta">Tamil</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black uppercase text-slate-400 tracking-wider">Full Residential Address (Manual Type)</label>
            <div className="relative">
              <textarea
                value={formData.address}
                onChange={e => setFormData(p => ({ ...p, address: e.target.value }))}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 transition-all font-medium min-h-[100px] pr-12"
                placeholder="Enter your complete address manually here..."
              />
              {IS_MAPS_VALID && (
                <GeocodingSync 
                  address={formData.address} 
                  onLocUpdate={(loc) => setFormData(p => ({ ...p, location: loc }))}
                  isGeocoding={isGeocoding}
                  setIsGeocoding={setIsGeocoding}
                />
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase text-slate-400 tracking-wider">Confirm Your Location on Map</label>
              {isGeocoding && <span className="text-[10px] font-black text-red-600 animate-pulse uppercase">Syncing Address...</span>}
            </div>
            {IS_MAPS_VALID ? (
              <MapSelector 
                location={formData.location} 
              />
            ) : (
              <div className="w-full h-[200px] flex flex-col items-center justify-center text-slate-400 gap-3 bg-red-50 border-2 border-dashed border-red-100 rounded-3xl">
                <Shield className="w-10 h-10 opacity-20" />
                <p className="text-[10px] font-black uppercase text-red-700 tracking-widest text-center px-8">
                  Live Map Preview requires a valid API key
                </p>
              </div>
            )}
          </div>

          <div className="p-6 bg-red-50 rounded-2xl border border-red-100">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-100 rounded-lg text-red-600">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-red-900 uppercase tracking-wide">Live Location</p>
                    <p className="text-xs text-red-700 font-medium">
                      {formData.location.lat ? `${formData.location.lat.toFixed(4)}, ${formData.location.lng.toFixed(4)}` : 'Not set'}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleGetLocation}
                    disabled={locLoading}
                    className="px-4 py-2 bg-red-600 text-white text-[10px] font-black rounded-lg hover:bg-red-700 active:scale-95 disabled:opacity-50 transition-all uppercase tracking-wider shadow-sm"
                  >
                    {locLoading ? '...' : 'Update GPS'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 p-4 bg-white rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 text-slate-500">
            <Shield className="w-5 h-5" />
            <span className="text-xs font-medium max-w-[240px]">Your phone number is only shared when you accept an emergency request.</span>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-8 py-4 bg-slate-900 text-white font-black rounded-xl hover:bg-slate-800 active:scale-95 disabled:opacity-50 transition-all shadow-xl shadow-slate-200 uppercase tracking-widest text-xs"
          >
            {loading ? 'Saving...' : profile ? 'Save Changes' : 'Complete Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
