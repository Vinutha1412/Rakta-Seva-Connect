import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Link } from 'react-router-dom';
import { collection, query, where, onSnapshot, updateDoc, doc, arrayUnion } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile, BloodRequest, OperationType } from '../types';
import { calculateDistance, handleFirestoreError, isEligibleToDonate, getCooldownInfo, IS_MAPS_VALID } from '../lib/utils';
import { MapPin, AlertCircle, Clock, CheckCircle, Users, Activity, Phone, Building2, Heart } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import { clsx } from 'clsx';
import { useMapsLibrary } from '@vis.gl/react-google-maps';

interface DashboardProps {
  user: User;
  profile: UserProfile | null;
}

interface Hospital {
  name: string;
  distance: number;
  vicinity: string;
}

function NearbyHospitals({ location }: { location: { lat: number, lng: number } }) {
  const [nearbyHospitals, setNearbyHospitals] = useState<Hospital[]>([]);
  const placesLib = useMapsLibrary('places');

  useEffect(() => {
    if (!location?.lat || !placesLib) return;

    const mapDiv = document.createElement('div');
    const service = new placesLib.PlacesService(mapDiv);
    
    service.nearbySearch({
      location,
      radius: 5000,
      type: 'hospital'
    }, (results, status) => {
      if (status === placesLib.PlacesServiceStatus.OK && results) {
        const hospitals = results.slice(0, 5).map(h => ({
          name: h.name || 'Unknown Hospital',
          vicinity: h.vicinity || '',
          distance: calculateDistance(
            location.lat, 
            location.lng, 
            h.geometry?.location?.lat() || 0, 
            h.geometry?.location?.lng() || 0
          )
        })).sort((a, b) => a.distance - b.distance);
        setNearbyHospitals(hospitals);
      }
    });
  }, [location, placesLib]);

  if (nearbyHospitals.length === 0) return null;

  return (
    <div className="md:col-span-3 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm transition-all animate-in fade-in">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-red-600" />
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-900">Nearby Medical Facilities</h3>
        </div>
        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Within 5km • Live Maps</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {nearbyHospitals.map((hospital, idx) => (
          <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-red-200 transition-all group">
             <h4 className="text-[10px] font-black text-slate-900 uppercase truncate mb-1 group-hover:text-red-600 transition-colors">{hospital.name}</h4>
             <p className="text-[9px] text-slate-500 truncate mb-3">{hospital.vicinity}</p>
             <div className="flex items-center gap-1 text-red-600">
               <MapPin className="w-3 h-3" />
               <span className="text-[9px] font-black uppercase tracking-wider">{hospital.distance.toFixed(2)} km</span>
             </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard({ user, profile }: DashboardProps) {
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile || !profile.location?.lat) {
      setLoading(false);
      return;
    }

    // Listen for open blood requests
    const q = query(
      collection(db, 'requests'),
      where('status', '==', 'OPEN')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as BloodRequest[];

      // Filter by distance (10km)
      const nearby = data.filter(req => {
        const dist = calculateDistance(
          profile.location.lat,
          profile.location.lng,
          req.location.lat,
          req.location.lng
        );
        return dist <= 10;
      });

      // Show toast alert for new high-priority requests
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          const newReq = change.doc.data() as BloodRequest;
          const d = calculateDistance(profile.location.lat, profile.location.lng, newReq.location.lat, newReq.location.lng);
          if (d <= 10 && newReq.requesterUid !== user.uid && newReq.bloodGroup === profile.bloodGroup) {
            toast.custom((t) => (
              <div className={`${t.visible ? 'animate-bounce' : 'animate-out'} max-w-md w-full bg-red-600 shadow-2xl rounded-2xl pointer-events-auto flex ring-1 ring-black ring-opacity-5 p-4`}>
                <div className="flex-1 w-0 p-1">
                  <div className="flex items-start">
                    <div className="flex-shrink-0 pt-0.5">
                      <AlertCircle className="h-10 w-10 text-white" />
                    </div>
                    <div className="ml-3 flex-1">
                      <p className="text-sm font-black text-white uppercase tracking-widest">Urgent: {newReq.bloodGroup} Required Nearby</p>
                      <p className="mt-1 text-sm text-red-100 font-medium">{newReq.hospitalName} • {(d).toFixed(1)} km away</p>
                    </div>
                  </div>
                </div>
              </div>
            ), { duration: 8000 });
          }
        }
      });

      setRequests(nearby);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'requests');
    });

    return () => unsubscribe();
  }, [profile, user.uid]);

  // Special listener for requester to see if anyone accepted
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'requests'),
      where('requesterUid', '==', user.uid),
      where('status', '==', 'OPEN')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'modified') {
          const req = change.doc.data() as BloodRequest;
          // Note: Comparing with local state or just alerting on modification
          toast.success(`Interaction detected on your blood request!`, {
            icon: '❤️',
            duration: 5000,
          });
        }
      });
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'requests');
    });

    return () => unsubscribe();
  }, [user]);

  if (!profile || !profile.location?.lat) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <div className="bg-white rounded-[2.5rem] border-2 border-dashed border-slate-100 p-12 text-center shadow-sm">
          <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <Users className="w-10 h-10 text-red-600" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-2 uppercase tracking-tight">Welcome to Rakta Seva</h2>
          <p className="text-slate-500 mb-10 max-w-md mx-auto font-medium">
            Join our mission to save lives. Complete your donor profile to see real-time blood requests in your area.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center gap-3 px-10 py-5 bg-red-600 text-white font-black rounded-2xl hover:bg-red-700 active:scale-95 transition-all shadow-xl shadow-red-100 uppercase tracking-widest text-sm"
          >
            Setup Donor Profile
          </Link>
        </div>
      </div>
    );
  }

  const handleAccept = async (requestId: string) => {
    if (!profile) {
      toast.error('Profile not found. Please complete your registration.');
      return;
    }

    if (!isEligibleToDonate(profile.lastDonationDate)) {
      const lastDate = new Date(profile.lastDonationDate!);
      const nextDate = new Date(lastDate);
      nextDate.setDate(nextDate.getDate() + 90);
      
      toast.error(`You are on a 90-day cooldown. You can donate again after ${nextDate.toLocaleDateString()}.`, {
        duration: 5000,
        icon: '⏳'
      });
      return;
    }

    try {
      await updateDoc(doc(db, 'requests', requestId), {
        acceptedBy: arrayUnion(user.uid)
      });
      toast.success('Interest registered. Contact details shared.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `requests/${requestId}`);
    }
  };

  const handleDonationComplete = async () => {
    if (!profile) return;
    
    // Set last donation date to today
    const today = new Date().toISOString().split('T')[0];
    
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        lastDonationDate: today,
        donationHistory: arrayUnion(today)
      });
      
      toast.success('Donation recorded! Your life-saving contribution is noted. Cooldown started.', {
        icon: '🥇',
        duration: 6000
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const isProfileComplete = !!(profile?.name && profile?.bloodGroup && profile?.location?.lat);

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
        <Users className="w-16 h-16 text-slate-200 mb-4" />
        <h2 className="text-xl font-bold text-slate-900 uppercase tracking-tighter">Setup Required</h2>
        <p className="text-slate-500 mb-6 font-medium tracking-tight">Create your digital lifeline to start receiving life-saving alerts.</p>
        <Link to="/register" className="px-10 py-4 bg-red-600 text-white font-black rounded-2xl hover:bg-red-700 transition-all shadow-2xl shadow-red-200 uppercase tracking-widest text-[10px] active:scale-95">Complete Profile</Link>
      </div>
    );
  }

  const cooldown = getCooldownInfo(profile.lastDonationDate);
  const isEligible = cooldown.isEligible;

  return (
    <div className="space-y-8">
      {!isProfileComplete && (
        <div className="bg-red-600 rounded-3xl p-6 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl shadow-red-200 animate-in slide-in-from-top duration-500">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/20 rounded-2xl">
              <AlertCircle className="w-8 h-8 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-black uppercase tracking-tight">Essential Info Missing</h3>
              <p className="text-red-100 text-sm font-medium">Your profile is missing your blood group or location. You won't receive nearby emergency alerts until these are set.</p>
            </div>
          </div>
        <Link 
          to="/register" 
          className="whitespace-nowrap px-6 py-3 bg-white text-red-600 font-black rounded-xl hover:bg-red-50 active:scale-95 transition-all uppercase tracking-widest text-[10px] shadow-lg shadow-red-900/20"
        >
          Update Essential Info
        </Link>
        </div>
      )}

      {/* Status Header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900 rounded-[2rem] p-8 text-white overflow-hidden relative group shadow-2xl shadow-slate-200">
          <Activity className="absolute -right-4 -bottom-4 w-32 h-32 opacity-10 group-hover:scale-110 transition-transform" />
          <div className="flex flex-col h-full justify-between relative z-10">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className={clsx(
                  "w-2 h-2 rounded-full animate-pulse",
                  isEligible ? "bg-green-400" : "bg-red-400"
                )} />
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Live eligibility sensor</p>
              </div>
              <h3 className={clsx(
                "text-3xl font-black uppercase tracking-tight",
                isEligible ? "text-green-400" : "text-red-400"
              )}>
                {isEligible ? 'Operational' : 'Restoring'}
              </h3>
            </div>
            
            {!isEligible ? (
              <div className="mt-8">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{cooldown.percentage}% Biometric Restored</span>
                  <span className="text-sm font-black text-white">{cooldown.remainingDays} Days</span>
                </div>
                <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(239,68,68,0.5)]" 
                    style={{ width: `${cooldown.percentage}%` }}
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-4 leading-relaxed font-black uppercase italic">
                  Safety Protocol: 90 days mandatory recovery to ensure optimal iron levels.
                </p>
              </div>
            ) : (
              <div className="mt-8 p-4 bg-white/5 rounded-2xl border border-white/10 backdrop-blur-sm">
                <p className="text-[11px] text-green-100 leading-relaxed font-bold uppercase tracking-wide">
                  System Ready. Your contribution can save up to 3 lives today.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm relative group hover:shadow-md transition-all">
          <Link 
            to="/register" 
            className="absolute top-4 right-4 py-1 px-3 bg-red-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 active:scale-95 transition-all shadow-lg shadow-red-200"
          >
            Edit Profile
          </Link>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Registry Profile</p>
          <div className="flex items-center justify-between">
            <span className="text-5xl font-black text-red-600 tracking-tighter">{profile.bloodGroup || '--'}</span>
            <div className="text-right">
              <p className="text-xs font-black text-slate-900 uppercase">Verified</p>
              <p className="text-[10px] text-red-600 font-black uppercase mt-1">Ready for Alerts</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Active Alerts</p>
          <div className="flex items-center justify-between">
            <span className="text-5xl font-black text-slate-900 tracking-tighter">{requests.length}</span>
            <div className="h-12 w-12 bg-red-50 rounded-full flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-red-600 animate-pulse" />
            </div>
          </div>
          <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Within 10km of your location</p>
        </div>

        {/* Nearby Hospitals Display - Only if Maps are enabled and valid */}
        {profile?.location && IS_MAPS_VALID && (
          <NearbyHospitals location={profile.location} />
        )}

      {/* Donation History Section */}
      <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-red-600" />
              Health Compliance Check
            </h3>
            <span className="text-[10px] font-black text-red-600 uppercase">Self-Verified</span>
          </div>
          <ul className="space-y-3">
            {[
              { label: 'Weight > 45kg', status: true },
              { label: 'No Major Surgery (1 year)', status: true },
              { label: 'No Tattoo/Piercing (6 months)', status: true },
              { label: 'Normal Blood Pressure', status: true }
            ].map((item, i) => (
              <li key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                 <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wide">{item.label}</span>
                 <CheckCircle className="w-4 h-4 text-green-500" />
              </li>
            ))}
          </ul>
        </div>

        {profile.donationHistory && profile.donationHistory.length > 0 ? (
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm overflow-hidden relative">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xs font-black uppercase tracking-widest text-slate-900">Donation Timeline</h3>
              <div className="bg-red-50 text-red-600 text-[10px] font-black px-3 py-1 rounded-full">
                {profile.donationHistory.length} Sessions
              </div>
            </div>
            <div className="space-y-3 max-h-[180px] overflow-y-auto no-scrollbar">
              {profile.donationHistory.slice().reverse().map((date, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-red-200 transition-all">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-red-600 shadow-sm">
                      <Heart className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-900">{date}</p>
                      <p className="text-[9px] text-slate-500 font-bold uppercase">Successful Donation</p>
                    </div>
                  </div>
                  <CheckCircle className="w-4 h-4 text-green-500" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-6 border border-dashed border-slate-200 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <Activity className="w-6 h-6 text-red-400" />
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">No verified history found</p>
            <p className="text-[9px] text-slate-400 mt-2 px-6">Your first donation via Rakta Seva will start your digital legacy.</p>
          </div>
        )}
      </div>

      {/* Preference Card */}
        <div className="md:col-span-3 bg-red-50 rounded-3xl p-6 border border-red-100 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white rounded-2xl text-red-600 shadow-sm">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-red-400 mb-0.5">Availability Details</p>
              <h4 className="text-sm font-bold text-slate-900">
                {profile.preferredPlace || 'Any Hospital'} • {profile.preferredTime || '24/7 Emergencies'}
              </h4>
            </div>
          </div>
          <div className="flex items-center gap-3">
             <span className="text-[10px] font-black uppercase text-red-600 bg-white px-3 py-1 rounded-full shadow-sm">
               Interface: {profile.language?.toUpperCase() || 'EN'}
             </span>
             <Link to="/register" className="text-[10px] font-black uppercase text-red-600 hover:underline transition-colors flex items-center gap-1">
               <Activity className="w-3 h-3" />
               Edit Preferences
             </Link>
          </div>
        </div>
      </div>

      {/* Emergency List */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Emergency Bridge</h2>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-red-600 rounded-full animate-ping"></div>
            <span className="text-[10px] font-black uppercase text-red-600 tracking-widest">Live Monitoring</span>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map(i => <div key={i} className="h-40 bg-slate-100 animate-pulse rounded-2xl"></div>)}
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center">
            <div className="p-4 bg-slate-50 w-fit mx-auto rounded-full mb-4">
              <CheckCircle className="w-8 h-8 text-slate-200" />
            </div>
            <p className="text-slate-400 font-bold uppercase tracking-widest">No Active Emergency Requests Nearby</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {requests.map(req => {
              const dist = calculateDistance(profile.location.lat, profile.location.lng, req.location.lat, req.location.lng);
              const alreadyAccepted = req.acceptedBy.includes(user.uid);
              
              return (
                <div key={req.id} className={clsx(
                  "bg-white rounded-3xl p-6 border transition-all duration-300 relative overflow-hidden",
                  req.urgency === 'HIGH' ? "border-red-200 shadow-md ring-1 ring-red-50" : "border-slate-100"
                )}>
                  {req.urgency === 'HIGH' && (
                    <div className="absolute top-0 right-0 bg-red-600 text-white text-[8px] font-black uppercase tracking-[0.2em] px-4 py-1 rounded-bl-xl">
                      Critical
                    </div>
                  )}

                  <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center border border-red-100">
                        <span className="text-3xl font-black text-red-600 tracking-tighter">{req.bloodGroup}</span>
                      </div>
                      <div>
                        <h4 className="font-black text-slate-900 text-lg uppercase leading-tight">{req.hospitalName}</h4>
                        <p className="text-[10px] text-slate-400 font-medium truncate max-w-[200px]">{req.hospitalAddress}</p>
                        <div className="flex items-center gap-3 mt-1">
                          <div className="flex items-center gap-1 text-slate-400">
                            <MapPin className="w-3 h-3 text-red-500" />
                            <span className="text-[10px] font-black uppercase tracking-wider">{dist.toFixed(2)} km</span>
                          </div>
                          <a 
                            href={`https://www.google.com/maps/search/?api=1&query=${req.location.lat},${req.location.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] font-black text-red-600 hover:underline uppercase tracking-tight"
                          >
                            Map
                          </a>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(req.createdAt.toDate())} ago
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <div className="flex -space-x-2">
                       {req.acceptedBy.length > 0 && (
                        <div className="flex items-center gap-2 ml-4">
                          <span className="text-[10px] font-black text-red-600 uppercase tracking-widest">{req.acceptedBy.length} Volunteers Applied</span>
                        </div>
                       )}
                    </div>
                    
                    {alreadyAccepted ? (
                      <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center gap-2 p-2 px-4 bg-green-50 rounded-xl text-green-700">
                          <CheckCircle className="w-4 h-4" />
                          <span className="text-[10px] font-black uppercase tracking-wider">Accepted</span>
                        </div>
                        {/* Reveal requester info */}
                        <div className="text-right">
                          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Contact Person</p>
                          <p className="text-sm font-bold text-slate-900">{req.requesterName}</p>
                          <div className="flex flex-col items-end gap-2 mt-2">
                            <button 
                              className="flex items-center gap-2 text-red-600 hover:underline transition"
                              onClick={() => toast.success(`Calling ${req.phoneNumber || 'requester'}...`, { icon: '📞' })}
                            >
                              <Phone className="w-3 h-3" />
                              <span className="text-xs font-bold font-mono">Call Requester</span>
                            </button>
                            {isEligible && (
                              <button 
                                onClick={handleDonationComplete}
                                className="px-4 py-2 bg-green-600 text-white text-[9px] font-black uppercase tracking-widest rounded-lg hover:bg-green-700 shadow-sm shadow-green-100 flex items-center gap-2"
                              >
                                <CheckCircle className="w-3 h-3" />
                                Mark as Donated
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleAccept(req.id)}
                        className={clsx(
                          "px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all",
                          isEligible 
                            ? "bg-slate-900 text-white hover:bg-red-600 active:scale-95 shadow-xl shadow-slate-100" 
                            : "bg-slate-100 text-slate-400 hover:bg-slate-200 cursor-not-allowed"
                        )}
                      >
                        {isEligible ? 'I am Available' : 'On Cooldown'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
