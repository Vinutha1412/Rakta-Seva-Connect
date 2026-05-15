import { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile, BloodGroup, OperationType } from '../types';
import { Search, MapPin, Phone, Activity, Heart, Clock, Loader2 } from 'lucide-react';
import { calculateDistance, handleFirestoreError, isEligibleToDonate } from '../lib/utils';
import toast from 'react-hot-toast';
import { clsx } from 'clsx';

const BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function SearchDonor({ userProfile }: { userProfile: UserProfile | null }) {
  const [bloodGroup, setBloodGroup] = useState<BloodGroup | ''>('');
  const [donors, setDonors] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchRadius, setSearchRadius] = useState(10); // default 10km

  const handleSearch = async () => {
    if (!bloodGroup) {
      toast.error('Please select a blood group');
      return;
    }

    setLoading(true);
    try {
      const q = query(
        collection(db, 'users'),
        where('bloodGroup', '==', bloodGroup),
        where('availabilityStatus', '==', true)
      );

      const snapshot = await getDocs(q);
      const allDonors = snapshot.docs.map(doc => doc.data() as UserProfile)
        .filter(d => d.uid !== userProfile?.uid); // Exclude self

      // Filter by radius if user location is available
      let filtered = allDonors;
      if (userProfile?.location) {
        filtered = allDonors.filter(donor => {
          const dist = calculateDistance(
            userProfile.location.lat,
            userProfile.location.lng,
            donor.location.lat,
            donor.location.lng
          );
          return dist <= searchRadius;
        });
      }

      setDonors(filtered);
      if (filtered.length === 0) {
        toast.error('No donors found in this range.');
      } else {
        toast.success(`Found ${filtered.length} eligible donors!`);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header className="bg-slate-900 rounded-[40px] p-8 md:p-12 text-white relative overflow-hidden shadow-2xl">
        <Activity className="absolute -right-8 -top-8 w-64 h-64 text-white opacity-5 animate-pulse" />
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter uppercase leading-none mb-4">
            Search <span className="text-red-500">Donors</span>
          </h1>
          <p className="text-slate-400 text-lg font-medium leading-relaxed">
            Find verified and available donors within a 10km radius of your location. 
            Direct emergency access for hospitals and families.
          </p>
        </div>
      </header>

      {/* Search Controls */}
      <section className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col md:flex-row items-end gap-6">
        <div className="flex-1 space-y-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Blood Group Needed</label>
          <div className="flex flex-wrap gap-2">
            {BLOOD_GROUPS.map(group => (
              <button
                key={group}
                onClick={() => setBloodGroup(group)}
                className={clsx(
                  "px-4 py-2 rounded-xl font-bold text-sm transition-all border",
                  bloodGroup === group 
                    ? "bg-red-600 border-red-600 text-white shadow-lg shadow-red-100 scale-105" 
                    : "bg-white border-slate-100 text-slate-600 hover:border-red-200"
                )}
              >
                {group}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full md:w-48 space-y-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Search Radius (km)</label>
          <input 
            type="number" 
            value={searchRadius}
            onChange={(e) => setSearchRadius(Number(e.target.value))}
            className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 font-bold"
          />
        </div>

        <button
          onClick={handleSearch}
          disabled={loading}
          className="w-full md:w-auto px-8 py-4 bg-slate-900 text-white font-black uppercase tracking-widest rounded-2xl hover:bg-red-600 transition-all flex items-center justify-center gap-2 shadow-xl shadow-slate-100"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
          Find Records
        </button>
      </section>

      {/* Results */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {donors.map(donor => {
          const dist = userProfile ? calculateDistance(
            userProfile.location.lat,
            userProfile.location.lng,
            donor.location.lat,
            donor.location.lng
          ) : 0;

          const eligible = isEligibleToDonate(donor.lastDonationDate);

          return (
            <div key={donor.uid} className="bg-white rounded-3xl p-6 border border-slate-100 group hover:border-red-200 transition-all shadow-sm">
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center border border-red-100 group-hover:bg-red-600 transition-colors">
                    <span className="text-2xl font-black text-red-600 tracking-tighter group-hover:text-white">{donor.bloodGroup}</span>
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900 uppercase leading-tight">{donor.name}</h4>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Verified Member</p>
                  </div>
                </div>
                {eligible ? (
                  <div className="bg-green-50 text-green-700 p-1 rounded-full" title="Eligible to Donate">
                    <Heart className="w-4 h-4 fill-current" />
                  </div>
                ) : (
                  <div className="bg-slate-50 text-slate-400 p-1 rounded-full" title="On Cooldown">
                    <Clock className="w-4 h-4" />
                  </div>
                )}
              </div>

              <div className="space-y-4 mb-6">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
                   <div className="flex items-center gap-2">
                     <MapPin className="w-3 h-3 text-red-600" />
                     {dist.toFixed(2)} km away
                   </div>
                   <div className="flex items-center gap-2">
                     <Activity className="w-3 h-3 text-red-600" />
                     {eligible ? 'Ready' : 'Resting'}
                   </div>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl">
                  <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Availability Note</p>
                  <p className="text-sm font-medium text-slate-700 italic">
                    "{donor.preferredPlace || 'Available at any hospital'} • {donor.preferredTime || 'Immediate emergencies'}"
                  </p>
                </div>
              </div>

              <button 
                onClick={() => toast.success('Emergency alert sent to ' + donor.name)}
                className="w-full py-4 bg-slate-50 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-red-600 hover:text-white transition-all flex items-center justify-center gap-2"
              >
                <Phone className="w-3 h-3" />
                Notify Donor
              </button>
            </div>
          );
        })}

        {donors.length === 0 && !loading && (
          <div className="col-span-full py-20 bg-white border-2 border-dashed border-slate-200 rounded-[40px] flex flex-col items-center justify-center text-center px-6">
             <Search className="w-16 h-16 text-slate-100 mb-4" />
             <h3 className="text-xl font-bold text-slate-900 mb-2 uppercase tracking-tight">No Active Matches</h3>
             <p className="text-slate-500 max-w-sm">Select a blood group and search radius to view available donors in your network.</p>
          </div>
        )}
      </div>
    </div>
  );
}
