"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import PartnerPreferenceQuiz from "./PartnerPreferenceQuiz";
import NoticeModal, { NoticeState } from "../NoticeModal";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NIC_RE = /^([0-9]{9}[vVxX]|[0-9]{12})$/; // old 9-digit+letter or new 12-digit Sri Lankan NIC
const PHONE_RE = /^0[0-9]{9}$/; // local 10-digit format, e.g. 0771234567

function validateImageFile(file: File): string {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return "Only JPG or PNG images are allowed";
  if (file.size > MAX_IMAGE_SIZE) return "File size must be under 5MB";
  if (file.size === 0) return "File appears to be empty";
  return "";
}

// Max date = 18 years ago from today; min date = a sane lower bound so
// nobody can pick an absurd date of birth.
const maxDob = (() => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().split("T")[0];
})();
const minDob = (() => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 100);
  return d.toISOString().split("T")[0];
})();

export default function MultiStepProfileForm() {
  const router = useRouter();
  const [step, setStep] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  // Field Options Lists
  const qualificationOptions = ["GCE O/L", "GCE A/L", "Diploma", "Bachelors", "Masters", "PhD", "Professional"];
  const bodyTypeOptions = ["Slim", "Average", "Athletic", "Heavy"];
  const skinToneOptions = ["Fair", "Wheatish", "Tan", "Dark"];
  const religionOptions = ["Buddhist", "Hindu", "Christian", "Muslim", "Other"];
  const casteOptions = ["Govi", "Karava", "Durava", "Salagama", "Rada", "Other", "Any"];
  const nakathaOptions = ["Aswida", "Berana", "Kethi", "Rohini", "Muwasira", "Ada", "Punasal", "Pusha", "Aslesha"];
  const suggestedHobbies = ["Reading", "Traveling", "Cooking", "Music", "Dancing", "Photography", "Gardening", "Yoga", "Hiking", "Movies", "Gaming", "Sports"];

  // Primary State Data maps
  const [profileData, setProfileData] = useState({
    email: "test_user@example.com", // Fallback local tracker
    preferred_name: "",
    gender: "Male",
    date_of_birth: "1998-05-12",
    age: "28",
    nic: "",
    phone: "",
    address: "",
    province: "Western",
    district: "Colombo",
    city: "Colombo",
    height: "170",
    weight: "65",
    body_type: "Average",
    skin_tone: "Tan",
    occupation: "Software Engineer",
    monthly_income: "150000",
    religion: "Buddhist",
    caste: "Govi",
    personality: "Balanced",
    birth_time: "",
    birth_place: "",
    nakatha: "Aswida",
    smoking: "No",
    drinking: "No",
    family_type: "Nuclear",
    family_background: "Moderate",
    family_income: "350000"
  });

  const [preferenceData, setPreferenceData] = useState({
    min_age: "22",
    max_age: "35",
    min_height: "150",
    max_height: "190",
    min_income: "0",
    family_background: "Moderate",
    accepts_children: "Doesn't Matter",
    horoscope_required: false,
  });

  // Dynamic Array trackers
  const [qualifications, setQualifications] = useState<string[]>(["Bachelors"]);
  const [selQual, setSelQual] = useState("Bachelors");

  const [hobbies, setHobbies] = useState<string[]>([]);
  const [customHobby, setCustomHobby] = useState("");

  const [targetReligions, setTargetReligions] = useState<string[]>([]);
  const [targetDistricts, setTargetDistricts] = useState<string[]>([]);
  const [targetCastes, setTargetCastes] = useState<string[]>([]);
  const [targetEducations, setTargetEducations] = useState<string[]>([]);
  const [targetOccupations, setTargetOccupations] = useState<string[]>([]);
  const [smokingAcceptable, setSmokingAcceptable] = useState<string[]>([]);
  const [drinkingAcceptable, setDrinkingAcceptable] = useState<string[]>([]);

  // Raw Binary File Hooks
  const [profilePic, setProfilePic] = useState<File | null>(null);
  const [profilePicError, setProfilePicError] = useState("");
  const [horoscopeImage, setHoroscopeImage] = useState<File | null>(null);
  const [horoscopeImageError, setHoroscopeImageError] = useState("");

  // Step 1 & 2 field errors — validated on blur/change and re-checked
  // before advancing past their step, so bad data can't reach step 4.
  const [errors, setErrors] = useState<Record<string, string>>({});

  // This trial wizard creates a matchmaking.PersonalInfo record — a
  // separate, disconnected pool/profile from the real post-registration
  // one. An already-registered account filling this out again would just
  // create an orphaned second identity with no bearing on their real
  // profile, so send them to their real dashboard instead.
  useEffect(() => {
    if (typeof window !== "undefined" && localStorage.getItem("access_token")) {
      router.push("/proposal_consent/marriage_seeker");
    }
  }, [router]);

  // Dynamic calculation of age based on DOB updates
  useEffect(() => {
    if (!profileData.date_of_birth) return;
    const dob = new Date(profileData.date_of_birth);
    const rightNow = new Date();
    let currentAge = rightNow.getFullYear() - dob.getFullYear();
    const mDiff = rightNow.getMonth() - dob.getMonth();
    if (mDiff < 0 || (mDiff === 0 && rightNow.getDate() < dob.getDate())) {
      currentAge--;
    }
    setProfileData(prev => ({ ...prev, age: String(currentAge >= 0 ? currentAge : 0) }));
  }, [profileData.date_of_birth]);

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setProfileData({ ...profileData, [e.target.name]: e.target.value });
  };

  // Re-validates a single field and writes its error (or clears it) into
  // `errors` — called on blur so mistakes surface before Next Step, not
  // just at final submit.
  const validateField = (name: string, value: string) => {
    let message = "";
    switch (name) {
      case "preferred_name":
        if (!value.trim()) message = "Preferred name is required";
        break;
      case "email":
        if (!value.trim()) message = "Email is required";
        else if (!EMAIL_RE.test(value)) message = "Enter a valid email address";
        break;
      case "date_of_birth": {
        if (!value) { message = "Date of birth is required"; break; }
        const dobDate = new Date(value);
        if (isNaN(dobDate.getTime())) { message = "Enter a valid date"; break; }
        if (value > maxDob) message = "You must be at least 18 years old";
        else if (value < minDob) message = "Enter a valid date of birth";
        break;
      }
      case "nic":
        if (!value.trim()) message = "NIC number is required";
        else if (!NIC_RE.test(value.trim())) message = "Enter a valid NIC (e.g. 991234567V or 199912345678)";
        break;
      case "height": {
        const n = Number(value);
        if (!value) message = "Height is required";
        else if (isNaN(n) || n < 120 || n > 230) message = "Enter a height between 120cm and 230cm";
        break;
      }
      case "weight": {
        const n = Number(value);
        if (!value) message = "Weight is required";
        else if (isNaN(n) || n < 30 || n > 250) message = "Enter a weight between 30kg and 250kg";
        break;
      }
      case "phone":
        if (value.trim() && !PHONE_RE.test(value.trim())) message = "Enter a valid 10-digit phone number (e.g. 0771234567)";
        break;
      case "occupation":
        if (!value.trim()) message = "Occupation is required";
        break;
      case "monthly_income": {
        const n = Number(value);
        if (!value) message = "Monthly income is required";
        else if (isNaN(n) || n < 0) message = "Enter a valid amount";
        break;
      }
    }
    setErrors(prev => ({ ...prev, [name]: message }));
    return message === "";
  };

  const handleProfileBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    validateField(e.target.name, e.target.value);
  };

  // Fields required to advance past each step — re-validated as a batch so
  // Next Step can't be used to skip past an invalid field that was never
  // blurred (e.g. filled via autofill).
  const STEP_FIELDS: Record<number, string[]> = {
    1: ["preferred_name", "email", "date_of_birth", "nic", "height", "weight", "phone"],
    2: ["occupation", "monthly_income"],
  };

  const validateStep = (stepNumber: number): boolean => {
    const fields = STEP_FIELDS[stepNumber] || [];
    let allValid = true;
    fields.forEach(name => {
      const ok = validateField(name, (profileData as Record<string, string>)[name]);
      if (!ok) allValid = false;
    });
    if (stepNumber === 1 && profilePicError) allValid = false;
    if (stepNumber === 3 && horoscopeImageError) allValid = false;
    return allValid;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep(s => s + 1);
  };

  const addTag = (item: string, currentTags: string[], setTags: React.Dispatch<React.SetStateAction<string[]>>) => {
    if (!currentTags.includes(item)) setTags([...currentTags, item]);
  };

  const removeTag = (itemToRemove: string, currentTags: string[], setTags: React.Dispatch<React.SetStateAction<string[]>>) => {
    setTags(currentTags.filter(t => t !== itemToRemove));
  };

  const handleProfilePicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file);
    setProfilePicError(err);
    setProfilePic(err ? null : file);
    if (err) e.target.value = "";
  };

  const handleHoroscopeImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file);
    setHoroscopeImageError(err);
    setHoroscopeImage(err ? null : file);
    if (err) e.target.value = "";
  };

  const handleSubmit = async () => {
    if (!validateStep(1) || !validateStep(2)) {
      setNotice({
        variant: "error",
        title: "Missing or invalid details",
        message: "Please go back and fix the highlighted fields before submitting.",
      });
      return;
    }

    setIsLoading(true);
    const dataHub = new FormData();

    // Map profile text criteria
    Object.entries(profileData).forEach(([key, val]) => dataHub.append(key, val));

    // Map preference criteria explicitly (rather than a generic prefixing
    // loop) since some of these are booleans/lists that need their own
    // encoding, and a couple of preferenceData keys share a name with a
    // profileData key (e.g. family_background) — that ambiguity is exactly
    // what silently dropped the family-background preference before.
    dataHub.append("pref_min_age", preferenceData.min_age);
    dataHub.append("pref_max_age", preferenceData.max_age);
    dataHub.append("pref_min_height", preferenceData.min_height);
    dataHub.append("pref_max_height", preferenceData.max_height);
    dataHub.append("pref_min_income", preferenceData.min_income);
    dataHub.append("pref_family_background", preferenceData.family_background);
    dataHub.append("pref_accepts_children", preferenceData.accepts_children);
    dataHub.append("pref_horoscope_required", String(preferenceData.horoscope_required));

    // Handle role calculations implicitly based on selected gender configurations
    dataHub.append("role", profileData.gender === "Male" ? "Groom" : "Bride");

    // Flatten lists out for multi-part array transmission
    qualifications.forEach(q => dataHub.append("highest_qualifications[]", q));
    hobbies.forEach(h => dataHub.append("hobbies[]", h));
    targetReligions.forEach(r => dataHub.append("pref_religions[]", r));
    targetDistricts.forEach(d => dataHub.append("pref_districts[]", d));
    targetCastes.forEach(c => dataHub.append("pref_castes[]", c));
    targetEducations.forEach(e => dataHub.append("pref_educations[]", e));
    targetOccupations.forEach(o => dataHub.append("pref_occupations[]", o));
    smokingAcceptable.forEach(s => dataHub.append("pref_smoking[]", s));
    drinkingAcceptable.forEach(d => dataHub.append("pref_drinking[]", d));

    // Append direct binary uploads if present
    if (profilePic) dataHub.append("profile_picture", profilePic);
    if (horoscopeImage) dataHub.append("horoscope_image", horoscopeImage);

    try {
      const res = await fetch("http://127.0.0.1:8000/api/matchmaking/register/", {
        method: "POST",
        body: dataHub // Content-Type left completely blank to force multipart boundary rendering
      });

      if (res.ok) {
        localStorage.setItem("vv_trial_email", profileData.email);
        setNotice({
          variant: "success",
          title: "Profile saved successfully!",
          message: "Your matchmaking profile has been compiled. Let's find your best match.",
          confirmLabel: "Continue",
          onConfirm: () => router.push("/matchmaking/dashboard"),
        });
      } else {
        const errors = await res.json().catch(() => "Payload sync fault occurred.");
        setNotice({
          variant: "error",
          title: "Couldn't submit your profile",
          message: typeof errors === "string" ? errors : JSON.stringify(errors, null, 2),
        });
      }
    } catch (err) {
      console.error(err);
      setNotice({ variant: "error", title: "Network error", message: "Could not reach the server. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const fieldError = (name: string) => errors[name];
  const inputCls = (name: string) =>
    `vv-input${fieldError(name) ? " vv-input-error" : ""}`;

  // Marks a label as compulsory. Applied only to fields that are actually
  // enforced (see STEP_FIELDS / validateField / profilePicError above) so
  // the asterisk never promises validation that isn't really there.
  const RequiredLabel = ({ children }: { children: React.ReactNode }) => (
    <label className="field-label">
      {children} <span aria-hidden="true" style={{ color: "#B3261E" }}>*</span>
      <span className="sr-only"> (required)</span>
    </label>
  );

  return (
    <div className="min-h-screen py-16 px-4 md:px-8" style={{ background: "var(--mm-bg-main)", color: "#2E2B2B" }}>
      <div
        className="max-w-4xl mx-auto p-8 md:p-12 rounded-2xl border backdrop-blur-md shadow-[0_20px_50px_rgba(101,29,50,0.14)]"
        style={{ background: "var(--mm-panel)", borderColor: "var(--mm-border)" }}
      >

        {/* Step Indicator Header */}
        <div className="mb-10">
          <div className="flex justify-between items-center text-xs tracking-[0.2em] uppercase font-semibold" style={{ color: "#651D32" }}>
            <span>Step {step} of 4 • {step === 1 ? "Identity" : step === 2 ? "Career & Education" : step === 3 ? "Astrology" : "Who Are You Looking For?"}</span>
            <span>{step * 25}% Complete</span>
          </div>
          <div className="w-full h-[2px] mt-3" style={{ background: "rgba(198,161,91,0.25)" }}>
            <div className="h-[2px] transition-all duration-500" style={{ width: `${step * 25}%`, background: "#651D32" }}></div>
          </div>
          {step < 4 && (
            <p className="mt-3 text-[11px]" style={{ color: "#8a7a6d" }}>
              <span aria-hidden="true" style={{ color: "#B3261E" }}>*</span> Compulsory field
            </p>
          )}
        </div>

        {/* STEP 1: Personal Profile */}
        {step === 1 && (
          <div className="space-y-6">
            <h3 className="font-cormorant text-3xl font-light" style={{ color: "#651D32" }}>Personal Base Setup</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <RequiredLabel>Email Identity</RequiredLabel>
                <input type="email" name="email" value={profileData.email} onChange={handleProfileChange} onBlur={handleProfileBlur} className={inputCls("email")} />
                {fieldError("email") && <p className="vv-field-error">{fieldError("email")}</p>}
              </div>
              <div>
                <RequiredLabel>Preferred Name</RequiredLabel>
                <input type="text" name="preferred_name" value={profileData.preferred_name} onChange={handleProfileChange} onBlur={handleProfileBlur} className={inputCls("preferred_name")} />
                {fieldError("preferred_name") && <p className="vv-field-error">{fieldError("preferred_name")}</p>}
              </div>
              <div>
                <label className="field-label">Gender Identity (Auto-maps Role)</label>
                <select name="gender" value={profileData.gender} onChange={handleProfileChange} className="vv-input">
                  <option value="Male">Male (Groom)</option>
                  <option value="Female">Female (Bride)</option>
                </select>
              </div>
              <div>
                <RequiredLabel>Date of Birth</RequiredLabel>
                <input type="date" name="date_of_birth" min={minDob} max={maxDob} value={profileData.date_of_birth} onChange={handleProfileChange} onBlur={handleProfileBlur} className={inputCls("date_of_birth")} />
                {fieldError("date_of_birth") && <p className="vv-field-error">{fieldError("date_of_birth")}</p>}
              </div>
              <div>
                <label className="field-label">Calculated Age (Automatic)</label>
                <input type="text" disabled value={`${profileData.age} Years Old`} className="vv-input" style={{ background: "rgba(198,161,91,0.12)", color: "#651D32", cursor: "not-allowed" }} />
              </div>
              <div>
                <RequiredLabel>NIC Number</RequiredLabel>
                <input type="text" name="nic" placeholder="e.g. 991234567V" value={profileData.nic} onChange={handleProfileChange} onBlur={handleProfileBlur} className={inputCls("nic")} />
                {fieldError("nic") && <p className="vv-field-error">{fieldError("nic")}</p>}
              </div>
              <div>
                <RequiredLabel>Height (cm)</RequiredLabel>
                <input type="number" name="height" min={120} max={230} value={profileData.height} onChange={handleProfileChange} onBlur={handleProfileBlur} className={inputCls("height")} />
                {fieldError("height") && <p className="vv-field-error">{fieldError("height")}</p>}
              </div>
              <div>
                <RequiredLabel>Weight (kg)</RequiredLabel>
                <input type="number" name="weight" min={30} max={250} value={profileData.weight} onChange={handleProfileChange} onBlur={handleProfileBlur} className={inputCls("weight")} />
                {fieldError("weight") && <p className="vv-field-error">{fieldError("weight")}</p>}
              </div>
              <div>
                <label className="field-label">Body Type</label>
                <select name="body_type" value={profileData.body_type} onChange={handleProfileChange} className="vv-input">
                  {bodyTypeOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label">Skin Tone</label>
                <select name="skin_tone" value={profileData.skin_tone} onChange={handleProfileChange} className="vv-input">
                  {skinToneOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label">Phone Number (Optional)</label>
                <input type="tel" name="phone" placeholder="0771234567" value={profileData.phone} onChange={handleProfileChange} onBlur={handleProfileBlur} className={inputCls("phone")} />
                {fieldError("phone") && <p className="vv-field-error">{fieldError("phone")}</p>}
              </div>
              <div>
                <RequiredLabel>Profile Picture</RequiredLabel>
                <input type="file" accept="image/jpeg,image/jpg,image/png" onChange={handleProfilePicChange} className="vv-input" style={{ padding: "10px 16px", height: "auto" }} />
                {profilePicError && <p className="vv-field-error">{profilePicError}</p>}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Career & Multi-Education */}
        {step === 2 && (
          <div className="space-y-6">
            <h3 className="font-cormorant text-3xl font-light" style={{ color: "#651D32" }}>Career & Education Pipeline</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <RequiredLabel>Current Occupation</RequiredLabel>
                <input type="text" name="occupation" value={profileData.occupation} onChange={handleProfileChange} onBlur={handleProfileBlur} className={inputCls("occupation")} />
                {fieldError("occupation") && <p className="vv-field-error">{fieldError("occupation")}</p>}
              </div>
              <div>
                <RequiredLabel>Monthly Basic Revenue (LKR)</RequiredLabel>
                <input type="number" name="monthly_income" min={0} value={profileData.monthly_income} onChange={handleProfileChange} onBlur={handleProfileBlur} className={inputCls("monthly_income")} />
                {fieldError("monthly_income") && <p className="vv-field-error">{fieldError("monthly_income")}</p>}
              </div>

              {/* Multi Selection Dropdown System for Qualifications */}
              <div className="md:col-span-2 p-4 border rounded-xl space-y-3" style={{ background: "rgba(198,161,91,0.06)", borderColor: "rgba(198,161,91,0.3)" }}>
                <label className="field-label">Add Academic Qualifications</label>
                <div className="flex gap-3">
                  <select value={selQual} onChange={e => setSelQual(e.target.value)} className="vv-input" style={{ flex: 1 }}>
                    {qualificationOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                  <button type="button" onClick={() => addTag(selQual, qualifications, setQualifications)} className="vv-chip-add-btn">
                    <Plus className="w-4 h-4"/> Stack
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {qualifications.map(q => (
                    <span key={q} className="vv-chip">
                      {q} <X className="w-3.5 h-3.5 text-red-400 cursor-pointer hover:text-red-500" onClick={() => removeTag(q, qualifications, setQualifications)}/>
                    </span>
                  ))}
                </div>
              </div>

              {/* Hobbies & Interests — feeds the shared-interest compatibility
                  bonus (see _jaccard_fit on the backend), so surfacing this
                  is what makes that scoring signal actually mean something. */}
              <div className="md:col-span-2 p-4 border rounded-xl space-y-3" style={{ background: "rgba(198,161,91,0.06)", borderColor: "rgba(198,161,91,0.3)" }}>
                <label className="field-label">Hobbies &amp; Interests</label>
                <div className="flex flex-wrap gap-2">
                  {suggestedHobbies.map(h => (
                    <button
                      type="button"
                      key={h}
                      onClick={() => addTag(h, hobbies, setHobbies)}
                      disabled={hobbies.includes(h)}
                      className="vv-chip-toggle"
                    >
                      {h}
                    </button>
                  ))}
                </div>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={customHobby}
                    onChange={e => setCustomHobby(e.target.value)}
                    placeholder="Add your own…"
                    className="vv-input"
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    onClick={() => { if (customHobby.trim()) { addTag(customHobby.trim(), hobbies, setHobbies); setCustomHobby(""); } }}
                    className="vv-chip-add-btn"
                  >
                    <Plus className="w-4 h-4"/> Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {hobbies.map(h => (
                    <span key={h} className="vv-chip">
                      {h} <X className="w-3.5 h-3.5 text-red-400 cursor-pointer hover:text-red-500" onClick={() => removeTag(h, hobbies, setHobbies)}/>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Religion & Custom Horoscope Asset */}
        {step === 3 && (
          <div className="space-y-6">
            <h3 className="font-cormorant text-3xl font-light" style={{ color: "#651D32" }}>Astrological Matrix Specifications</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="field-label">Religion Group</label>
                <select name="religion" value={profileData.religion} onChange={handleProfileChange} className="vv-input">
                  {religionOptions.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label">Lineage Caste</label>
                <select name="caste" value={profileData.caste} onChange={handleProfileChange} className="vv-input">
                  {casteOptions.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label">Nakatha Star Sign (Optional)</label>
                <select name="nakatha" value={profileData.nakatha} onChange={handleProfileChange} className="vv-input">
                  {nakathaOptions.map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label">Time of Birth (Optional)</label>
                <input type="text" name="birth_time" placeholder="e.g. 09:23 PM" value={profileData.birth_time} onChange={handleProfileChange} className="vv-input" />
              </div>
              <div className="md:col-span-2">
                <label className="field-label">Place of Birth (Optional)</label>
                <input type="text" name="birth_place" placeholder="e.g. Kandy General Hospital" value={profileData.birth_place} onChange={handleProfileChange} className="vv-input" />
              </div>
              <div className="md:col-span-3 p-4 border rounded-xl" style={{ background: "rgba(198,161,91,0.06)", borderColor: "rgba(198,161,91,0.3)" }}>
                <label className="field-label">Upload Digital Horoscope Asset (Optional Image Upload)</label>
                <input type="file" accept="image/jpeg,image/jpg,image/png" onChange={handleHoroscopeImageChange} className="vv-input" style={{ padding: "10px 16px", height: "auto" }} />
                {horoscopeImageError && <p className="vv-field-error">{horoscopeImageError}</p>}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Interactive partner-preference quiz — one quick question
            at a time instead of a dense form, with its own back/continue
            navigation (the generic wizard nav below is hidden for this step). */}
        {step === 4 && (
          <PartnerPreferenceQuiz
            preferenceData={preferenceData}
            setPreferenceData={setPreferenceData}
            religion={{ values: targetReligions, setValues: setTargetReligions }}
            caste={{ values: targetCastes, setValues: setTargetCastes }}
            education={{ values: targetEducations, setValues: setTargetEducations }}
            occupation={{ values: targetOccupations, setValues: setTargetOccupations }}
            district={{ values: targetDistricts, setValues: setTargetDistricts }}
            smoking={{ values: smokingAcceptable, setValues: setSmokingAcceptable }}
            drinking={{ values: drinkingAcceptable, setValues: setDrinkingAcceptable }}
            religionOptions={religionOptions}
            casteOptions={casteOptions}
            educationOptions={qualificationOptions}
            onExitToPreviousStep={() => setStep(3)}
            onFinish={handleSubmit}
            isLoading={isLoading}
          />
        )}

        {/* Wizard Navigation Controller System — steps 1-3 only; step 4
            (the quiz) has its own back/continue built in. */}
        {step < 4 && (
          <div className="mt-12 flex justify-between items-center pt-6 border-t" style={{ borderColor: "rgba(198,161,91,0.3)" }}>
            {step > 1 && (
              <button type="button" onClick={() => setStep(s => s - 1)} className="vv-btn-outline">
                Previous
              </button>
            )}
            <div className="ml-auto">
              <button type="button" onClick={goNext} className="btn-gold" style={{ width: "auto", padding: "0 32px" }}>
                Next Step
              </button>
            </div>
          </div>
        )}

      </div>
      <NoticeModal notice={notice} onClose={() => setNotice(null)} />
    </div>
  );
}
