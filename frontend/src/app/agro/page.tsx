'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '../../context/AppContext';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  Tractor,
  CloudRain,
  Wind,
  Droplet,
  Sparkles,
  Stethoscope,
  TrendingUp,
  Award,
  Volume2,
  Edit3,
  Save,
  Sprout,
  Thermometer,
} from 'lucide-react';

export default function AgroHubPage() {
  const { farmerProfile, updateFarmerProfile, weather, language, speakText } = useApp();

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState(farmerProfile);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateFarmerProfile(profileForm);
    setIsEditingProfile(false);
  };

  const weatherChartData = weather.forecast.map((f) => ({
    day: f.day,
    temp: f.temp,
    rain: f.rainChance,
  }));

  return (
    <div className="space-y-6 pb-10">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl rf-hero-gradient text-white p-6 sm:p-8 shadow-card border border-forest-700">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-limeaccent-300">
              <Tractor className="w-3.5 h-3.5" />
              <span>Agro MedKnow Nexus</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {language === 'ta'
                ? 'உழவன் வேளாண் வழிகாட்டி & வானிலை மையம்'
                : 'Smart Agriculture & Weather Intelligence Hub'}
            </h1>
            <p className="text-xs sm:text-sm text-sage-200 leading-relaxed">
              {language === 'ta'
                ? 'மண் சத்து பகுப்பாய்வு, நிகழ்நேர வானிலை எச்சரிக்கை மற்றும் பயிர் மேலாண்மை வழிகாட்டுதல்.'
                : 'Localized soil chemistry profiling, 5-day agro-meteorology forecasts, and precision AI farming tools.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              const text =
                language === 'ta'
                  ? `விவசாய நண்பரே, உங்கள் ${farmerProfile.village} பகுதியில் இன்றைய வெப்பநிலை ${weather.temp} டிகிரி செல்சியஸ். ${weather.activeAlert?.titleTamil || ''}. ${weather.activeAlert?.actionTamil || ''}`
                  : `Farmer advisory for ${farmerProfile.village}: Temperature ${weather.temp} degrees Celsius, humidity ${weather.humidity} percent. ${weather.activeAlert?.title || ''}. ${weather.activeAlert?.action || ''}`;
              speakText(text, language);
            }}
            className="flex items-center gap-2 bg-limeaccent-400 hover:bg-limeaccent-300 text-forest-900 font-bold px-4 py-2.5 rounded-xl text-xs shadow-sm transition-colors self-start md:self-center"
          >
            <Volume2 className="w-4 h-4" />
            <span>{language === 'ta' ? 'வானிலை குரல் ஆலோசனை' : 'Listen Weather Advisory'}</span>
          </button>
        </div>
      </div>

      {/* Farmer Profile + Weather Station */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Farmer Profile */}
        <div className="lg:col-span-4 rf-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-sage-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-sage-100 text-forest-800 flex items-center justify-center">
                <Sprout className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-sage-900">Farmer Soil Profile</h2>
                <p className="text-[11px] text-sage-500">
                  {farmerProfile.village}, {farmerProfile.district}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsEditingProfile(!isEditingProfile)}
              className="text-xs font-bold text-emerald-700 hover:text-forest-800 flex items-center gap-1"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isEditingProfile ? 'Cancel' : 'Edit'}</span>
            </button>
          </div>

          {isEditingProfile ? (
            <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-sage-700 mb-1">Farmer Name</label>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-sage-200 bg-sage-50"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-sage-700 mb-1">Land (Acres)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={profileForm.landSizeAcres}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, landSizeAcres: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-sage-200 bg-sage-50"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-sage-700 mb-1">Soil Type</label>
                  <select
                    value={profileForm.soilType}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, soilType: e.target.value as any })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-sage-200 bg-sage-50 capitalize"
                  >
                    <option value="alluvial">Alluvial</option>
                    <option value="red">Red Soil</option>
                    <option value="black">Black Soil</option>
                    <option value="clay">Clayey</option>
                    <option value="laterite">Laterite</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block font-semibold text-sage-700 mb-1">N</label>
                  <input
                    type="number"
                    value={profileForm.nitrogen}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, nitrogen: Number(e.target.value) })
                    }
                    className="w-full px-2 py-2 rounded-xl border border-sage-200 bg-sage-50"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-sage-700 mb-1">P</label>
                  <input
                    type="number"
                    value={profileForm.phosphorus}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, phosphorus: Number(e.target.value) })
                    }
                    className="w-full px-2 py-2 rounded-xl border border-sage-200 bg-sage-50"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-sage-700 mb-1">K</label>
                  <input
                    type="number"
                    value={profileForm.potassium}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, potassium: Number(e.target.value) })
                    }
                    className="w-full px-2 py-2 rounded-xl border border-sage-200 bg-sage-50"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-sage-700 mb-1">pH</label>
                  <input
                    type="number"
                    step="0.1"
                    value={profileForm.ph}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, ph: Number(e.target.value) })
                    }
                    className="w-full px-2 py-2 rounded-xl border border-sage-200 bg-sage-50"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full bg-forest-800 hover:bg-forest-700 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Farm Profile</span>
              </button>
            </form>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 bg-sage-50 rounded-2xl border border-sage-200 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-sage-500">
                  Registered Cultivator
                </span>
                <h3 className="font-extrabold text-sm text-forest-800">{farmerProfile.name}</h3>
                <p className="text-sage-600">
                  {farmerProfile.village}, {farmerProfile.district}
                </p>
                <p className="text-sage-700 pt-1">
                  Land: <strong>{farmerProfile.landSizeAcres} Acres</strong> • Soil:{' '}
                  <strong className="capitalize">{farmerProfile.soilType}</strong>
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="font-bold text-sage-500 uppercase tracking-wider text-[10px]">
                  Soil Chemistry (NPK & pH)
                </span>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { k: 'N', v: farmerProfile.nitrogen },
                    { k: 'P', v: farmerProfile.phosphorus },
                    { k: 'K', v: farmerProfile.potassium },
                    { k: 'pH', v: farmerProfile.ph },
                  ].map((item) => (
                    <div key={item.k} className="p-2.5 rounded-xl bg-sage-50 border border-sage-200">
                      <span className="text-[10px] text-sage-400 font-bold block">{item.k}</span>
                      <strong className="text-sm font-extrabold text-forest-800">{item.v}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                href="/agro/recommend"
                className="w-full bg-forest-800 hover:bg-forest-700 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-limeaccent-400" />
                <span>Compute Best Crop Match →</span>
              </Link>
            </div>
          )}
        </div>

        {/* Weather Station */}
        <div className="lg:col-span-8 rf-card p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-sage-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-sage-900">
                Agro-Meteorological Weather Station
              </h2>
              <p className="text-xs text-sage-500">Thanjavur & Cauvery Delta Radar Feed</p>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Live Telemetry
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-sage-50 border border-sage-200 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-sage-200 text-forest-800 flex items-center justify-center">
                <Thermometer className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <span className="text-sage-500 text-[10px] block">Temp</span>
                <strong className="text-lg font-extrabold text-sage-900">{weather.temp}°C</strong>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-sage-50 border border-sage-200 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-sage-200 text-sky-600 flex items-center justify-center">
                <Droplet className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sage-500 text-[10px] block">Humidity</span>
                <strong className="text-lg font-extrabold text-sage-900">{weather.humidity}%</strong>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-sage-50 border border-sage-200 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-sage-200 text-emerald-600 flex items-center justify-center">
                <Wind className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sage-500 text-[10px] block">Wind</span>
                <strong className="text-sm font-extrabold text-sage-900">{weather.windSpeed} km/h</strong>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-sage-50 border border-sage-200 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-sage-200 text-sky-700 flex items-center justify-center">
                <CloudRain className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sage-500 text-[10px] block">Rain Prob.</span>
                <strong className="text-lg font-extrabold text-sky-700">
                  {weather.rainfallProbability}%
                </strong>
              </div>
            </div>
          </div>

          {/* 5-day Rain & Temp Trend Chart */}
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={weatherChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6EEE7" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#65826B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#65826B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #DCE6DE', fontSize: '12px' }} />
                <Bar dataKey="rain" fill="#38BDF8" radius={[6, 6, 0, 0]} name="Rain Chance (%)" />
                <Line type="monotone" dataKey="temp" stroke="#123B2A" strokeWidth={2.5} dot={{ r: 4 }} name="Temp (°C)" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            {weather.forecast.map((fc, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-sage-50 border border-sage-200 text-center space-y-1">
                <span className="text-xs font-bold text-sage-800 block">{fc.day}</span>
                <span className="text-xl block">{fc.icon}</span>
                <span className="text-xs font-extrabold text-forest-800 block">{fc.temp}°C</span>
                <span className="text-[10px] text-sky-700 font-semibold block">{fc.rainChance}% Rain</span>
                <p className="text-[10px] text-sage-600 leading-tight pt-1 border-t border-sage-200 line-clamp-2">
                  {language === 'ta' ? fc.advisoryTamil : fc.advisory}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4 Sub-Module Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            href: '/agro/disease-detect',
            icon: <Stethoscope className="w-5 h-5 text-emerald-700" />,
            titleEn: 'AI Crop Disease Doctor',
            titleTa: 'AI பயிர் நோய் மருத்துவர்',
            desc: 'Upload leaf photo for pathogen detection & organic treatment.',
            cta: 'Diagnose Crop →',
          },
          {
            href: '/agro/recommend',
            icon: <Sparkles className="w-5 h-5 text-forest-800" />,
            titleEn: 'Soil & Crop Advisor',
            titleTa: 'மண் & பயிர் பரிந்துரை',
            desc: 'High-yield crop matching based on NPK, pH & ROI.',
            cta: 'Select Best Crop →',
          },
          {
            href: '/agro/market',
            icon: <TrendingUp className="w-5 h-5 text-sky-700" />,
            titleEn: 'Mandi Market & Buyers',
            titleTa: 'மண்டி நேரடி விலை',
            desc: 'Real-time spot rates, 7-day charts & direct wholesalers.',
            cta: 'Explore Mandi →',
          },
          {
            href: '/agro/schemes',
            icon: <Award className="w-5 h-5 text-emerald-700" />,
            titleEn: 'Govt Schemes & DBT',
            titleTa: 'அரசு திட்டங்கள் & கடன்',
            desc: 'PM-KISAN, Solar pumpset subsidy, PMFBY & KCC loans.',
            cta: 'Check Eligibility →',
          },
        ].map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="rf-card rf-card-interactive p-5 flex flex-col justify-between space-y-4 group"
          >
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-sage-100 border border-sage-200 flex items-center justify-center">
                {card.icon}
              </div>
              <h3 className="font-bold text-sm text-sage-900 group-hover:text-forest-800">
                {language === 'ta' ? card.titleTa : card.titleEn}
              </h3>
              <p className="text-xs text-sage-500 leading-relaxed">{card.desc}</p>
            </div>
            <span className="text-xs font-bold text-emerald-700">{card.cta}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
