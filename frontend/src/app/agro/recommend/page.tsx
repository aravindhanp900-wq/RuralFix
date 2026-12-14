'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../../context/AppContext';
import { computeCropRecommendations } from '../../../services/aiEngine';
import { CropRecommendation } from '../../../types';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  Sparkles,
  RefreshCw,
  Sliders,
  Award,
  CheckCircle2,
  Droplet,
  Calendar,
} from 'lucide-react';

function parseRupeeNumber(text: string): number {
  const digits = text.replace(/[^0-9]/g, '');
  return digits ? Number(digits) : 0;
}

export default function CropRecommendationPage() {
  const { farmerProfile, language } = useApp();

  const [nitrogen, setNitrogen] = useState<number>(farmerProfile.nitrogen || 140);
  const [phosphorus, setPhosphorus] = useState<number>(farmerProfile.phosphorus || 55);
  const [potassium, setPotassium] = useState<number>(farmerProfile.potassium || 165);
  const [ph, setPh] = useState<number>(farmerProfile.ph || 6.8);
  const [soilType, setSoilType] = useState<string>(farmerProfile.soilType || 'alluvial');
  const [landAcres, setLandAcres] = useState<number>(farmerProfile.landSizeAcres || 4.5);

  const [recommendations, setRecommendations] = useState<CropRecommendation[]>(() =>
    computeCropRecommendations({
      nitrogen: farmerProfile.nitrogen || 140,
      phosphorus: farmerProfile.phosphorus || 55,
      potassium: farmerProfile.potassium || 165,
      ph: farmerProfile.ph || 6.8,
      soilType: farmerProfile.soilType || 'alluvial',
      landSizeAcres: farmerProfile.landSizeAcres || 4.5,
    })
  );

  const handleCompute = (e: React.FormEvent) => {
    e.preventDefault();
    const result = computeCropRecommendations({
      nitrogen,
      phosphorus,
      potassium,
      ph,
      soilType,
      landSizeAcres: landAcres,
    });
    setRecommendations(result);
  };

  const profitComparisonData = useMemo(
    () =>
      recommendations.map((c) => ({
        name: c.cropName.split('(')[0].trim(),
        Investment: parseRupeeNumber(c.investmentPerAcre),
        NetProfit: parseRupeeNumber(c.estimatedProfit),
      })),
    [recommendations]
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sage-200 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-100 border border-sage-200 text-forest-800 text-xs font-bold mb-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>Precision Agronomy & ROI Engine</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-900 tracking-tight">
            {language === 'ta'
              ? 'AI மண் பரிசோதனை & பயிர் பரிந்துரை'
              : 'AI Soil & Crop Recommendation'}
          </h1>
          <p className="text-xs sm:text-sm text-sage-500 mt-0.5">
            {language === 'ta'
              ? 'உங்கள் நிலத்தின் NPK, pH அளவுகளுக்கேற்ப அதிக மகசூல் தரும் பயிர்களைத் தேர்வு செய்க.'
              : 'Match your soil N-P-K chemistry, pH, and acreage with top-yielding crops and profit forecasts.'}
          </p>
        </div>

        <div className="bg-white border border-sage-200 px-4 py-2.5 rounded-xl text-xs shadow-xs self-start sm:self-center">
          <span className="text-sage-500 block text-[10px] font-bold uppercase">Active Soil Baseline</span>
          <span className="font-bold text-forest-800 capitalize">
            {soilType} Soil • pH {ph} • {landAcres} Acres
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Soil Input Panel */}
        <div className="lg:col-span-4 rf-card p-5 sm:p-6 space-y-5 h-fit">
          <div className="flex items-center justify-between border-b border-sage-100 pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-sage-900">
                {language === 'ta' ? 'மண் சத்து & நில அளவு' : 'Soil Chemistry & Land'}
              </h2>
            </div>
            <span className="text-[10px] font-mono text-sage-500">NPK Model</span>
          </div>

          <form onSubmit={handleCompute} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-sage-700 mb-1.5">Soil Texture Type</label>
              <select
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-sage-200 bg-sage-50 capitalize text-xs font-semibold text-sage-900 focus:ring-2 focus:ring-emerald-600/30 focus:outline-none"
              >
                <option value="alluvial">Alluvial Soil (வண்டல் மண்)</option>
                <option value="red">Red Loam Soil (செம்மண்)</option>
                <option value="black">Black Regur Soil (கரிசல் மண்)</option>
                <option value="clay">Clayey Soil (களிமண்)</option>
                <option value="laterite">Laterite Soil (சரளை மண்)</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between items-center font-bold text-sage-700 mb-1.5">
                <span>Land Size (Acres)</span>
                <input
                  type="number"
                  min="0.5"
                  max="50"
                  step="0.5"
                  value={landAcres}
                  onChange={(e) => setLandAcres(Math.max(0.5, Number(e.target.value)))}
                  className="w-20 text-right px-2 py-1 rounded-lg border border-sage-200 bg-sage-50 font-mono text-forest-800"
                />
              </div>
              <input
                type="range"
                min="0.5"
                max="25"
                step="0.5"
                value={landAcres}
                onChange={(e) => setLandAcres(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>

            {[
              { label: 'Nitrogen (N) kg/ha', val: nitrogen, set: setNitrogen, min: 40, max: 240 },
              { label: 'Phosphorus (P) kg/ha', val: phosphorus, set: setPhosphorus, min: 15, max: 120 },
              { label: 'Potassium (K) kg/ha', val: potassium, set: setPotassium, min: 40, max: 250 },
            ].map((field) => (
              <div key={field.label}>
                <div className="flex justify-between items-center font-bold text-sage-700 mb-1">
                  <span>{field.label}</span>
                  <input
                    type="number"
                    min={field.min}
                    max={field.max}
                    value={field.val}
                    onChange={(e) => field.set(Number(e.target.value))}
                    className="w-16 text-right px-2 py-0.5 rounded-lg border border-sage-200 bg-sage-50 font-mono text-forest-800"
                  />
                </div>
                <input
                  type="range"
                  min={field.min}
                  max={field.max}
                  value={field.val}
                  onChange={(e) => field.set(Number(e.target.value))}
                  className="w-full accent-emerald-600"
                />
              </div>
            ))}

            {/* Soil pH Selector */}
            <div className="space-y-2">
              <div className="flex justify-between font-bold text-sage-700">
                <span>Soil pH Level</span>
                <span className={`font-mono ${ph >= 6.0 && ph <= 7.5 ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {ph} ({ph < 6.5 ? 'Acidic' : ph > 7.5 ? 'Alkaline' : 'Optimal Neutral'})
                </span>
              </div>
              <input
                type="range"
                min="5.0"
                max="9.0"
                step="0.1"
                value={ph}
                onChange={(e) => setPh(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
              <div className="h-2 rounded-full bg-gradient-to-r from-rose-400 via-emerald-500 to-sky-500 opacity-80" />
            </div>

            <button
              type="submit"
              className="w-full bg-forest-800 hover:bg-forest-700 text-white font-bold py-3 rounded-xl text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className="w-4 h-4 text-limeaccent-400" />
              <span>{language === 'ta' ? 'பரிந்துரைகளை கணக்கிடுக' : 'Compute Best Profit Crops'}</span>
            </button>
          </form>
        </div>

        {/* Recommendations + Chart */}
        <div className="lg:col-span-8 space-y-5">
          {/* Yield & Investment Comparison Chart */}
          <div className="rf-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-sage-900">
                  {language === 'ta'
                    ? 'முதலீடு vs நிகர லாபம் ஒப்பீடு'
                    : 'Estimated Investment vs. Net Profit Comparison'}
                </h2>
                <p className="text-xs text-sage-500">Projected INR totals for {landAcres} Acres</p>
              </div>
              <span className="text-[11px] font-bold bg-sage-100 text-forest-800 px-2.5 py-1 rounded-full border border-sage-200">
                Top {recommendations.length} Matches
              </span>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={profitComparisonData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6EEE7" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#65826B' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    tick={{ fontSize: 11, fill: '#65826B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: any) => `₹${Number(value).toLocaleString('en-IN')}`}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #DCE6DE', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Investment" fill="#9AC0A2" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="NetProfit" fill="#123B2A" radius={[6, 6, 0, 0]} name="Net Profit" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Crop Cards */}
          <div className="space-y-4">
            {recommendations.map((crop, idx) => (
              <div
                key={crop.id}
                className={`rf-card p-5 sm:p-6 space-y-4 ${
                  idx === 0 ? 'border-emerald-600 ring-2 ring-emerald-600/15' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sage-100 pb-3.5">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-sage-100 border border-sage-200 flex items-center justify-center text-2xl">
                      {crop.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        {idx === 0 && (
                          <span className="text-[10px] uppercase font-bold bg-forest-800 text-limeaccent-400 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                            <Award className="w-3 h-3" /> Best Soil Match
                          </span>
                        )}
                        <span className="text-[11px] text-sage-500 font-semibold">Rank #{idx + 1}</span>
                      </div>
                      <h3 className="text-base sm:text-lg font-extrabold text-sage-900 mt-0.5">
                        {language === 'ta' ? crop.cropNameTamil : crop.cropName}
                      </h3>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-2xl font-extrabold text-emerald-700 font-mono">
                      {crop.suitabilityScore}%
                    </span>
                    <span className="text-[10px] text-sage-500 uppercase font-bold block">
                      Suitability
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-sage-50 border border-sage-200">
                    <span className="text-[10px] text-sage-500 font-semibold block">Expected Yield</span>
                    <strong className="text-sage-900 font-bold block mt-0.5">
                      {language === 'ta' ? crop.expectedYieldTamil : crop.expectedYield}
                    </strong>
                  </div>

                  <div className="p-3 rounded-xl bg-sage-50 border border-sage-200">
                    <span className="text-[10px] text-sage-500 font-semibold block">Est. Investment</span>
                    <strong className="text-sage-900 font-bold block mt-0.5">
                      {crop.investmentPerAcre}
                    </strong>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <span className="text-[10px] text-emerald-800 font-bold block">Projected Profit</span>
                    <strong className="text-emerald-700 font-extrabold block mt-0.5 text-sm">
                      {crop.estimatedProfit}
                    </strong>
                  </div>

                  <div className="p-3 rounded-xl bg-sage-50 border border-sage-200">
                    <span className="text-[10px] text-sage-500 font-semibold block">Cycle & Water</span>
                    <strong className="text-sage-900 font-bold block mt-0.5 flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-emerald-600" />
                      {crop.durationDays}
                    </strong>
                    <span className="text-[10px] text-sage-600 flex items-center gap-1 mt-0.5">
                      <Droplet className="w-3 h-3 text-sky-600" />
                      {language === 'ta' ? crop.waterRequirementTamil : crop.waterRequirement} Water
                    </span>
                  </div>
                </div>

                <div className="p-3.5 bg-sage-50 rounded-xl border border-sage-200 text-xs space-y-1.5">
                  <span className="font-bold text-forest-800 text-[11px] block">
                    {language === 'ta' ? 'பரிந்துரைக்கான காரணங்கள்:' : 'Agronomic Justification:'}
                  </span>
                  <ul className="space-y-1 text-sage-700">
                    {(language === 'ta' ? crop.reasonsTamil : crop.reasons).map((reason, rIdx) => (
                      <li key={rIdx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
