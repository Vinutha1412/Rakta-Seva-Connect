import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { BloodGroup, OperationType } from '../types';
import { handleFirestoreError } from '../lib/utils';
import { AlertCircle, MapPin, Send, Hospital } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

interface RequestBloodProps {
  user: User;
}

const BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function RequestBlood({ user }: RequestBloodProps) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    bloodGroup: 'O+' as BloodGroup,
    hospitalName: '',
    hospitalAddress: '',
    urgency: 'NORMAL' as 'HIGH' | 'NORMAL',
    location: { lat: 0, lng: 0 },
  });

  const [locLoading, setLocLoading] = useState(false);

  const handleGetLocation = () => {
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData(prev => ({
          ...prev,
          location: { lat: pos.coords.latitude, lng: pos.coords.longitude }
        }));
        setLocLoading(false);
        toast.success('Hospital location set');
      },
      (err) => {
        console.error(err);
        setLocLoading(false);
        toast.error('Location error');
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.hospitalName || !formData.location.lat) {
      toast.error('Complete all fields');
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'requests'), {
        ...formData,
        requesterUid: user.uid,
        requesterName: user.displayName,
        status: 'OPEN',
        createdAt: serverTimestamp(),
        acceptedBy: []
      });
      toast.success('Emergency Request Broadcasted');
      navigate('/');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'requests');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="mb-10 text-center">
        <div className="inline-flex p-3 bg-red-100 rounded-full mb-4">
          <AlertCircle className="w-8 h-8 text-red-600" />
        </div>
        <h2 className="text-3xl font-black text-slate-900 tracking-tight">Post Emergency</h2>
        <p className="text-slate-500">Alert nearby donors of your blood group requirement.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
          <div className="p-8 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Required Group</label>
                <select
                  value={formData.bloodGroup}
                  onChange={e => setFormData(p => ({ ...p, bloodGroup: e.target.value as BloodGroup }))}
                  className="w-full px-4 py-4 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 font-bold text-xl text-red-600"
                >
                  {BLOOD_GROUPS.map(bg => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Urgency</label>
                <select
                  value={formData.urgency}
                  onChange={e => setFormData(p => ({ ...p, urgency: e.target.value as 'HIGH' | 'NORMAL' }))}
                  className="w-full px-4 py-4 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 font-bold"
                >
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">Critical (Immediate)</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Hospital Name</label>
              <div className="relative">
                <Hospital className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                <input
                  type="text"
                  value={formData.hospitalName}
                  onChange={e => setFormData(p => ({ ...p, hospitalName: e.target.value }))}
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 font-medium"
                  placeholder="Ex. Apollo Hospital"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Manual Address / Landmark</label>
              <textarea
                value={formData.hospitalAddress}
                onChange={e => setFormData(p => ({ ...p, hospitalAddress: e.target.value }))}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 font-medium text-sm min-h-[80px]"
                placeholder="Ex. Near Railway Station, Main Road, Block 4"
              />
            </div>

            <div className="p-4 bg-slate-900 rounded-2xl">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-red-500" />
                  <div className="text-xs">
                    <p className="text-white font-black uppercase tracking-wider">Hospital GPS</p>
                    <p className="text-slate-400 font-medium font-mono">
                      {formData.location.lat ? `${formData.location.lat.toFixed(4)}, ${formData.location.lng.toFixed(4)}` : 'Location Required'}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleGetLocation}
                    className="px-4 py-2 bg-white text-slate-900 text-[10px] font-black rounded-lg hover:bg-slate-100 transition-all uppercase tracking-wider"
                  >
                    Set Location
                  </button>
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !formData.location.lat}
            className="w-full flex items-center justify-center gap-3 py-6 bg-red-600 text-white font-black text-sm uppercase tracking-[0.2em] hover:bg-red-700 disabled:opacity-50 transition-all"
          >
            {loading ? 'Broadcasting...' : (
              <>
                <Send className="w-5 h-5" />
                Trigger Alert System
              </>
            )}
          </button>
        </div>
        
        <p className="text-center text-[10px] text-slate-400 font-medium uppercase tracking-widest px-8">
          This broadcast will instantly alert all eligible donors within a 10km radius of the hospital location.
        </p>
      </form>
    </div>
  );
}
