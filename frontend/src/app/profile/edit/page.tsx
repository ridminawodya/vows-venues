'use client';

import AuthGuard from '@/components/layout/AuthGuard';
import AppLayout from '@/components/layout/AppLayout';
import HoroscopeModule from '@/components/HoroscopeModule';
import ConstraintForm from '@/components/ConstraintForm';
import { useAuthStore } from '@/lib/auth';
import { profileApi } from '@/lib/api';
import { useState, useEffect } from 'react';
import { User, Users, Star, Compass, ShieldAlert, Heart, Save, CheckCircle2, FileImage } from 'lucide-react';

export default function ProfileEditPage() {
  return (
    <AuthGuard>
      <AppLayout>
        <ProfileEditContent />
      </AppLayout>
    </AuthGuard>
  );
}

function ProfileEditContent() {
  const { user, setUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'personal' | 'family' | 'religion' | 'lifestyle' | 'preferences' | 'photos'>('personal');
  
  // Section data states
  const [personal, setPersonal] = useState<any>(null);
  const [family, setFamily] = useState<any>(null);
  const [religion, setReligion] = useState<any>(null);
  const [lifestyle, setLifestyle] = useState<any>(null);
  const [preferences, setPreferences] = useState<any>(null);
  const [photos, setPhotos] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Fetch all profile details on mount
  useEffect(() => {
    const fetchAllData = async () => {
      try {
        setLoading(true);
        const pData = await profileApi.getPersonal();
        const fData = await profileApi.getFamily();
        const rData = await profileApi.getReligion();
        const lData = await profileApi.getLifestyle();
        const prefData = await profileApi.getPreferences();
        const photoList = await profileApi.getPhotos();

        setPersonal(pData);
        setFamily(fData);
        setReligion(rData);
        setLifestyle(lData);
        setPreferences(prefData);
        setPhotos(photoList);
      } catch (err) {
        console.error('Failed to load profile sections:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAllData();
  }, [user]);

  const triggerSuccessMsg = (text: string) => {
    setStatusMsg({ type: 'success', text });
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const triggerErrorMsg = (text: string) => {
    setStatusMsg({ type: 'error', text });
    setTimeout(() => setStatusMsg(null), 3550);
  };

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const updated = await profileApi.patchPersonal(personal);
      setPersonal(updated);
      triggerSuccessMsg('Personal details saved.');
    } catch (err) {
      triggerErrorMsg('Failed to save personal details.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const updated = await profileApi.patchFamily(family);
      setFamily(updated);
      triggerSuccessMsg('Family details saved.');
    } catch (err) {
      triggerErrorMsg('Failed to save family details.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveReligion = async (horoData: any) => {
    try {
      const updated = await profileApi.patchReligion(horoData);
      setReligion(updated);
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const handleSaveLifestyle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const updated = await profileApi.patchLifestyle(lifestyle);
      setLifestyle(updated);
      triggerSuccessMsg('Lifestyle details saved.');
    } catch (err) {
      triggerErrorMsg('Failed to save lifestyle details.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreferences = async (hard: any, soft: any) => {
    try {
      // Merge hard constraints and soft preferences for API submission
      const merged = { ...hard, ...soft };
      const updated = await profileApi.patchPreferences(merged);
      setPreferences(updated);
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append('image', file);
    try {
      setSaving(true);
      await profileApi.uploadPhoto(formData);
      const photoList = await profileApi.getPhotos();
      setPhotos(photoList);
      triggerSuccessMsg('Photo uploaded successfully.');
    } catch (err) {
      triggerErrorMsg('Failed to upload photo.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePhoto = async (id: number) => {
    try {
      setSaving(true);
      await profileApi.deletePhoto(id);
      const photoList = await profileApi.getPhotos();
      setPhotos(photoList);
      triggerSuccessMsg('Photo deleted.');
    } catch (err) {
      triggerErrorMsg('Failed to delete photo.');
    } finally {
      setSaving(false);
    }
  };

  const handleSetPrimaryPhoto = async (id: number) => {
    try {
      setSaving(true);
      await profileApi.patchPhoto(id, { is_primary: true });
      const photoList = await profileApi.getPhotos();
      setPhotos(photoList);
      triggerSuccessMsg('Primary profile photo updated.');
    } catch (err) {
      triggerErrorMsg('Failed to update primary photo.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-[#800020] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-[#800020]/75">Loading profile forms...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in-up">
      {/* ── Tabs Navigation ── */}
      <div className="flex flex-wrap border-b border-[#C5A059]/20 gap-1" role="tablist">
        {[
          { id: 'personal', label: 'Personal', icon: <User className="w-4 h-4" /> },
          { id: 'family', label: 'Family', icon: <Users className="w-4 h-4" /> },
          { id: 'religion', label: 'Religion/Horoscope', icon: <Star className="w-4 h-4" /> },
          { id: 'lifestyle', label: 'Lifestyle', icon: <Compass className="w-4 h-4" /> },
          { id: 'preferences', label: 'Match Preferences', icon: <Heart className="w-4 h-4" /> },
          { id: 'photos', label: 'Photos', icon: <FileImage className="w-4 h-4" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className="flex items-center gap-2 px-4 py-3 font-semibold text-xs border-b-2 transition-all cursor-pointer"
            style={{
              borderColor: activeTab === tab.id ? '#800020' : 'transparent',
              color: activeTab === tab.id ? '#800020' : '#1F1F1F/60',
            }}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Status Notifications */}
      {statusMsg && (
        <div className={`p-4 rounded-xl flex items-center gap-3 shadow-md ${statusMsg.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-rose-50 border border-rose-200 text-rose-800'}`}>
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm font-semibold">{statusMsg.text}</span>
        </div>
      )}

      {/* ── TAB PANELS ── */}

      {/* 1. PERSONAL DETAILS */}
      {activeTab === 'personal' && (
        <form onSubmit={handleSavePersonal} className="bg-white border border-[#C5A059]/20 rounded-3xl p-6 md:p-8 space-y-6 shadow-sm">
          <h2 className="font-serif text-lg font-bold text-[#800020]">Personal Identification & Attributes</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="field-label">First Name</label>
              <input type="text" value={personal.first_name || ''} onChange={(e) => setPersonal({ ...personal, first_name: e.target.value })} className="premium-input" />
            </div>
            <div>
              <label className="field-label">Last Name</label>
              <input type="text" value={personal.last_name || ''} onChange={(e) => setPersonal({ ...personal, last_name: e.target.value })} className="premium-input" />
            </div>
            <div>
              <label className="field-label">Gender</label>
              <select value={personal.gender || ''} onChange={(e) => setPersonal({ ...personal, gender: e.target.value })} className="premium-select">
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="field-label">Height (cm)</label>
              <input type="number" value={personal.height || ''} onChange={(e) => setPersonal({ ...personal, height: parseInt(e.target.value) || 0 })} className="premium-input" />
            </div>
            <div>
              <label className="field-label">District</label>
              <input type="text" value={personal.district || ''} onChange={(e) => setPersonal({ ...personal, district: e.target.value })} className="premium-input" />
            </div>
            <div>
              <label className="field-label">Province</label>
              <select value={personal.province || ''} onChange={(e) => setPersonal({ ...personal, province: e.target.value })} className="premium-select">
                <option value="Western">Western</option>
                <option value="Central">Central</option>
                <option value="Southern">Southern</option>
                <option value="Northern">Northern</option>
                <option value="Eastern">Eastern</option>
                <option value="North Western">North Western</option>
                <option value="North Central">North Central</option>
                <option value="Uva">Uva</option>
                <option value="Sabaragamuwa">Sabaragamuwa</option>
              </select>
            </div>
            <div>
              <label className="field-label">Religion</label>
              <select value={personal.religion || ''} onChange={(e) => setPersonal({ ...personal, religion: e.target.value })} className="premium-select">
                <option value="Buddhist">Buddhist</option>
                <option value="Hindu">Hindu</option>
                <option value="Catholic">Catholic</option>
                <option value="Christian">Christian</option>
                <option value="Islam">Islam</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="field-label">Caste / Community</label>
              <input type="text" value={personal.caste || ''} onChange={(e) => setPersonal({ ...personal, caste: e.target.value })} className="premium-input" />
            </div>
            <div>
              <label className="field-label">Education</label>
              <select value={personal.education || ''} onChange={(e) => setPersonal({ ...personal, education: e.target.value })} className="premium-select">
                <option value="Below O/L">Below O/L</option>
                <option value="O/L">O/L</option>
                <option value="A/L">A/L</option>
                <option value="Diploma">Diploma</option>
                <option value="Undergraduate">Undergraduate</option>
                <option value="Bachelor's">Bachelor's</option>
                <option value="Master's">Master's</option>
                <option value="PhD">PhD</option>
              </select>
            </div>
            <div>
              <label className="field-label">Profession</label>
              <input type="text" value={personal.profession || ''} onChange={(e) => setPersonal({ ...personal, profession: e.target.value })} className="premium-input" />
            </div>
            <div>
              <label className="field-label">Income Range</label>
              <select value={personal.income_range || ''} onChange={(e) => setPersonal({ ...personal, income_range: e.target.value })} className="premium-select">
                <option value="< 30k">&lt; 30,000 LKR</option>
                <option value="30k-60k">30,000–60,000 LKR</option>
                <option value="60k-100k">60,000–100,000 LKR</option>
                <option value="100k-200k">100,000–200,000 LKR</option>
                <option value="200k+">200,000+ LKR</option>
              </select>
            </div>
            <div>
              <label className="field-label">Migration Preferences</label>
              <select value={personal.migration_intent || ''} onChange={(e) => setPersonal({ ...personal, migration_intent: e.target.value })} className="premium-select">
                <option value="Sri Lanka Only">Sri Lanka Only</option>
                <option value="Open to Migration">Open to Migration</option>
                <option value="Prefer Migration">Prefer Migration</option>
                <option value="Already Abroad">Already Abroad</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="field-label">Bio (Description / Interests)</label>
              <textarea rows={4} value={personal.bio || ''} onChange={(e) => setPersonal({ ...personal, bio: e.target.value })} className="premium-input resize-none" />
            </div>
          </div>
          <div className="flex justify-end pt-4 border-t border-[#C5A059]/10">
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Personal Details'}
            </button>
          </div>
        </form>
      )}

      {/* 2. FAMILY DETAILS */}
      {activeTab === 'family' && (
        <form onSubmit={handleSaveFamily} className="bg-white border border-[#C5A059]/20 rounded-3xl p-6 md:p-8 space-y-6 shadow-sm">
          <h2 className="font-serif text-lg font-bold text-[#800020]">Family Heritage & Values</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="field-label">Family Type</label>
              <select value={family.family_type || ''} onChange={(e) => setFamily({ ...family, family_type: e.target.value })} className="premium-select">
                <option value="Nuclear">Nuclear</option>
                <option value="Joint">Joint</option>
                <option value="Extended">Extended</option>
              </select>
            </div>
            <div>
              <label className="field-label">Family Status</label>
              <select value={family.family_status || ''} onChange={(e) => setFamily({ ...family, family_status: e.target.value })} className="premium-select">
                <option value="Modest">Modest</option>
                <option value="Middle Class">Middle Class</option>
                <option value="Upper Middle Class">Upper Middle Class</option>
                <option value="Affluent">Affluent</option>
              </select>
            </div>
            <div>
              <label className="field-label">Father&apos;s Occupation</label>
              <input type="text" value={family.father_occupation || ''} onChange={(e) => setFamily({ ...family, father_occupation: e.target.value })} className="premium-input" />
            </div>
            <div>
              <label className="field-label">Mother&apos;s Occupation</label>
              <input type="text" value={family.mother_occupation || ''} onChange={(e) => setFamily({ ...family, mother_occupation: e.target.value })} className="premium-input" />
            </div>
            <div>
              <label className="field-label">Siblings Count</label>
              <input type="number" value={family.siblings_count === null ? '' : family.siblings_count} onChange={(e) => setFamily({ ...family, siblings_count: parseInt(e.target.value) || 0 })} className="premium-input" />
            </div>
            <div>
              <label className="field-label">Family Values</label>
              <select value={family.family_values || ''} onChange={(e) => setFamily({ ...family, family_values: e.target.value })} className="premium-select">
                <option value="Traditional">Traditional</option>
                <option value="Moderate">Moderate</option>
                <option value="Liberal">Liberal</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="field-label">About Family Background</label>
              <textarea rows={4} value={family.about_family || ''} onChange={(e) => setFamily({ ...family, about_family: e.target.value })} className="premium-input resize-none" />
            </div>
          </div>
          <div className="flex justify-end pt-4 border-t border-[#C5A059]/10">
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Family Background'}
            </button>
          </div>
        </form>
      )}

      {/* 3. RELIGION & HOROSCOPE */}
      {activeTab === 'religion' && (
        <HoroscopeModule initialData={religion} onSave={handleSaveReligion} />
      )}

      {/* 4. LIFESTYLE DETAILS */}
      {activeTab === 'lifestyle' && (
        <form onSubmit={handleSaveLifestyle} className="bg-white border border-[#C5A059]/20 rounded-3xl p-6 md:p-8 space-y-6 shadow-sm">
          <h2 className="font-serif text-lg font-bold text-[#800020]">Lifestyle & Habits</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="field-label">Dietary Type</label>
              <select value={lifestyle.diet || ''} onChange={(e) => setLifestyle({ ...lifestyle, diet: e.target.value })} className="premium-select">
                <option value="Vegetarian">Vegetarian</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
                <option value="Vegan">Vegan</option>
                <option value="Eggetarian">Eggetarian</option>
              </select>
            </div>
            <div>
              <label className="field-label">Smoking Habits</label>
              <select value={lifestyle.smoking || ''} onChange={(e) => setLifestyle({ ...lifestyle, smoking: e.target.value })} className="premium-select">
                <option value="Never">Never</option>
                <option value="Occasionally">Occasionally</option>
                <option value="Regularly">Regularly</option>
              </select>
            </div>
            <div>
              <label className="field-label">Drinking Habits</label>
              <select value={lifestyle.drinking || ''} onChange={(e) => setLifestyle({ ...lifestyle, drinking: e.target.value })} className="premium-select">
                <option value="Never">Never</option>
                <option value="Occasionally">Occasionally</option>
                <option value="Socially">Socially</option>
              </select>
            </div>
            <div>
              <label className="field-label">Exercise Frequency</label>
              <select value={lifestyle.exercise_freq || ''} onChange={(e) => setLifestyle({ ...lifestyle, exercise_freq: e.target.value })} className="premium-select">
                <option value="Never">Never</option>
                <option value="Rarely">Rarely</option>
                <option value="Weekly">Weekly</option>
                <option value="Daily">Daily</option>
              </select>
            </div>
            <div>
              <label className="field-label">Travel Frequency</label>
              <select value={lifestyle.travel_freq || ''} onChange={(e) => setLifestyle({ ...lifestyle, travel_freq: e.target.value })} className="premium-select">
                <option value="Rarely">Rarely</option>
                <option value="Sometimes">Sometimes</option>
                <option value="Frequently">Frequently</option>
              </select>
            </div>
            <div>
              <label className="field-label">Pets Compatibility</label>
              <select value={lifestyle.pets === null ? '' : (lifestyle.pets ? 'Yes' : 'No')} onChange={(e) => setLifestyle({ ...lifestyle, pets: e.target.value === 'Yes' })} className="premium-select">
                <option value="">Choose preference</option>
                <option value="Yes">Enjoys Pets</option>
                <option value="No">No Pets</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end pt-4 border-t border-[#C5A059]/10">
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Lifestyle Habits'}
            </button>
          </div>
        </form>
      )}

      {/* 5. PARTNER PREFERENCES & WEIGHTS */}
      {activeTab === 'preferences' && (
        <ConstraintForm
          initialHard={preferences}
          initialSoft={preferences}
          onSave={handleSavePreferences}
        />
      )}

      {/* 6. PHOTOS MANAGEMENT */}
      {activeTab === 'photos' && (
        <div className="bg-white border border-[#C5A059]/20 rounded-3xl p-6 md:p-8 space-y-6 shadow-sm">
          <h2 className="font-serif text-lg font-bold text-[#800020]">Profile Photos Management</h2>
          <p className="text-xs text-[#1F1F1F]/60">
            Upload up to 5 photos. Set a primary photo to show in match card feeds. All photos are securely stored.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            {photos.map((ph) => (
              <div key={ph.id} className="relative rounded-2xl overflow-hidden border border-[#C5A059]/20 bg-[#FAF8F6] aspect-square flex flex-col justify-end group">
                <img src={ph.image} alt="Profile Photo" className="absolute inset-0 w-full h-full object-cover" />
                <div className="relative z-10 bg-black/40 p-2 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity">
                  {!ph.is_primary && (
                    <button onClick={() => handleSetPrimaryPhoto(ph.id)} className="text-[10px] font-bold text-white hover:underline bg-[#800020] px-1.5 py-0.5 rounded">
                      Make Primary
                    </button>
                  )}
                  <button onClick={() => handleDeletePhoto(ph.id)} className="text-[10px] font-bold text-white bg-rose-600 hover:bg-rose-700 px-1.5 py-0.5 rounded">
                    Delete
                  </button>
                </div>
                {ph.is_primary && (
                  <span className="absolute top-2 left-2 badge badge-gold bg-[#C5A059] text-white px-2 py-0.5 text-[9px] rounded-full font-bold">
                    Primary
                  </span>
                )}
              </div>
            ))}
            
            {photos.length < 5 && (
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#C5A059]/40 hover:border-[#C5A059] rounded-2xl aspect-square cursor-pointer transition-all bg-[#FAF8F6]">
                <FileImage className="w-8 h-8 text-[#800020]/60 mb-2" />
                <span className="text-[10px] font-bold text-[#800020]">Upload photo</span>
                <input type="file" onChange={handlePhotoUpload} className="hidden" accept="image/*" />
              </label>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
