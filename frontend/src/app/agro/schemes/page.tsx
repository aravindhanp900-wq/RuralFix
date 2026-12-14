'use client';

import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { useApp } from '../../../context/AppContext';
import { GovtScheme } from '../../../types';
import {
  Award,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  ChevronRight,
  FileText,
  X,
} from 'lucide-react';

export default function SchemesPage() {
  const { govSchemes, farmerProfile, language } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSchemeForApply, setSelectedSchemeForApply] = useState<GovtScheme | null>(null);
  const [appliedState, setAppliedState] = useState(false);
  const [aadhaarNumber, setAadhaarNumber] = useState('XXXX-XXXX-8921');
  const [pattaNumber, setPattaNumber] = useState('TN-THJ-2026-4491');

  const [hasLand, setHasLand] = useState(true);
  const [hasAadhaarBankLink, setHasAadhaarBankLink] = useState(true);
  const [hasBorewell, setHasBorewell] = useState(true);

  const filtered = govSchemes.filter(
    (s) => selectedCategory === 'all' || s.category === selectedCategory
  );

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedState(true);
    confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
  };

  const requiredDocs = [
    language === 'ta' ? 'ஆதார் அட்டை & வங்கி கணக்கு இணைப்பு' : 'Aadhaar Card linked with Bank Account (NPCI)',
    language === 'ta' ? 'நில பட்டா / சிட்டா / அடங்கல் நகல்' : 'Land Patta / Chitta / Adangal Extract',
    language === 'ta' ? 'மண் வள அட்டை (Soil Health Card)' : 'Soil Health Card & Passport Photo',
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sage-200 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-100 border border-sage-200 text-forest-800 text-xs font-bold mb-1.5">
            <Award className="w-3.5 h-3.5 text-emerald-600" />
            <span>Government Welfare & DBT Subsidies</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-900 tracking-tight">
            {language === 'ta'
              ? 'அரசு மானியங்கள், பயிர்க்கடன் & நலத்திட்டங்கள்'
              : 'Government Agricultural Schemes & Subsidies'}
          </h1>
          <p className="text-xs sm:text-sm text-sage-500 mt-0.5">
            {language === 'ta'
              ? 'விவசாயிகளுக்கான நேரடி வங்கி பண உதவி, சோலார் பம்ப் மானியம் மற்றும் பயிர் காப்பீடு.'
              : 'Explore Direct Benefit Transfer grants, solar pump subsidies, crop insurance, and KCC loans.'}
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-sage-200 px-4 py-2.5 rounded-xl text-xs font-bold text-forest-800 shadow-xs self-start sm:self-center">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>DBT Verified Portal</span>
        </div>
      </div>

      {/* Interactive Eligibility Matcher */}
      <div className="rf-hero-gradient rounded-3xl p-5 sm:p-6 text-white shadow-card border border-forest-700 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-limeaccent-400" />
          <h2 className="text-base font-bold">
            {language === 'ta' ? 'உடனடி தகுதி சரிபார்ப்பு' : 'Instant Scheme Eligibility Checker'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <label className="p-3.5 rounded-2xl bg-white/10 border border-white/15 flex items-center gap-2.5 cursor-pointer hover:bg-white/15">
            <input
              type="checkbox"
              checked={hasLand}
              onChange={(e) => setHasLand(e.target.checked)}
              className="accent-limeaccent-400 rounded"
            />
            <span>Landholding Farmer (பட்டா)</span>
          </label>

          <label className="p-3.5 rounded-2xl bg-white/10 border border-white/15 flex items-center gap-2.5 cursor-pointer hover:bg-white/15">
            <input
              type="checkbox"
              checked={hasAadhaarBankLink}
              onChange={(e) => setHasAadhaarBankLink(e.target.checked)}
              className="accent-limeaccent-400 rounded"
            />
            <span>Aadhaar e-KYC Linked</span>
          </label>

          <label className="p-3.5 rounded-2xl bg-white/10 border border-white/15 flex items-center gap-2.5 cursor-pointer hover:bg-white/15">
            <input
              type="checkbox"
              checked={hasBorewell}
              onChange={(e) => setHasBorewell(e.target.checked)}
              className="accent-limeaccent-400 rounded"
            />
            <span>Well / Borewell Available</span>
          </label>

          <div className="p-3.5 rounded-2xl bg-limeaccent-400/20 border border-limeaccent-400/40 text-center flex flex-col justify-center">
            <span className="text-[10px] text-limeaccent-300 uppercase font-bold">Matched Schemes</span>
            <strong className="text-lg font-extrabold text-white">
              {hasLand && hasAadhaarBankLink ? '4 of 4 Eligible' : '2 of 4 Eligible'}
            </strong>
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-base font-bold text-sage-900">
          Available Schemes ({filtered.length})
        </h2>

        <div className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-xl border border-sage-200 text-xs font-bold">
          {[
            { id: 'all', label: 'All' },
            { id: 'subsidy', label: 'Capital Subsidy' },
            { id: 'income_support', label: 'Income Support' },
            { id: 'insurance', label: 'Crop Insurance' },
            { id: 'loan', label: 'KCC Loan' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-forest-800 text-white'
                  : 'text-sage-600 hover:text-forest-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Schemes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((scheme) => (
          <div
            key={scheme.id}
            className={`rf-card rf-card-interactive p-6 space-y-4 flex flex-col justify-between ${
              scheme.popularBadge ? 'border-emerald-600/50' : ''
            }`}
          >
            <div className="space-y-3.5">
              <div className="flex justify-between items-start gap-2">
                <div>
                  {scheme.popularBadge && (
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-limeaccent-100 text-forest-800 border border-limeaccent-300 px-2.5 py-0.5 rounded-full mb-1.5 inline-block">
                      High Demand DBT
                    </span>
                  )}
                  <h3 className="font-extrabold text-base sm:text-lg text-sage-900">
                    {language === 'ta' ? scheme.titleTamil : scheme.title}
                  </h3>
                </div>
                <span className="text-xs font-mono font-bold text-forest-800 bg-sage-100 px-2.5 py-1 rounded-lg border border-sage-200">
                  {scheme.id}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-sage-50 border border-sage-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-sage-500 block">
                  Grant / Benefit Value
                </span>
                <strong className="text-base sm:text-lg font-extrabold text-forest-800 block mt-0.5">
                  {language === 'ta' ? scheme.benefitAmountTamil : scheme.benefitAmount}
                </strong>
              </div>

              <p className="text-xs text-sage-600 leading-relaxed">
                {language === 'ta' ? scheme.descriptionTamil : scheme.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-sage-100">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sage-400 block">
                    Eligibility
                  </span>
                  <ul className="space-y-1 text-xs text-sage-700">
                    {(language === 'ta' ? scheme.eligibilityTamil : scheme.eligibility).map(
                      (item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sage-400 block">
                    Required Documents
                  </span>
                  <ul className="space-y-1 text-xs text-sage-700">
                    {requiredDocs.map((doc, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-forest-700 flex-shrink-0 mt-0.5" />
                        <span>{doc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-sage-100 flex items-center justify-between gap-2">
              <span className="text-xs text-sage-500">
                Deadline: <strong className="text-sage-900">{scheme.deadline}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedSchemeForApply(scheme);
                  setAppliedState(false);
                }}
                className="bg-forest-800 hover:bg-forest-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors"
              >
                <span>{language === 'ta' ? 'விண்ணப்பிக்க' : 'Apply / Generate Form'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Application Generator */}
      {selectedSchemeForApply && (
        <div className="fixed inset-0 z-50 bg-forest-950/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-elevated max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 space-y-4 border border-sage-200 animate-fade-up">
            <div className="flex justify-between items-start border-b border-sage-100 pb-3">
              <div>
                <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                  Fast-Track Application
                </span>
                <h3 className="text-base font-bold text-sage-900 mt-0.5">
                  {selectedSchemeForApply.title}
                </h3>
                <p className="text-xs text-forest-800 font-semibold">
                  {selectedSchemeForApply.benefitAmount}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSchemeForApply(null)}
                className="p-1.5 rounded-lg text-sage-400 hover:text-sage-800 hover:bg-sage-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {appliedState ? (
              <div className="p-6 text-center space-y-3 bg-emerald-50 rounded-2xl border border-emerald-200">
                <div className="w-12 h-12 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-extrabold text-forest-900">
                  Pre-Filled DBT Application Ready!
                </h4>
                <p className="text-xs text-sage-700">
                  Your e-KYC and Patta ({pattaNumber}) have been bundled into ticket{' '}
                  <strong className="font-mono">#DBT-2026-8812</strong>.
                </p>
                <div className="pt-2 flex flex-wrap justify-center gap-2">
                  <a
                    href={selectedSchemeForApply.applyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-forest-800 text-white font-bold px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
                  >
                    <span>Open Official Govt Portal</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setSelectedSchemeForApply(null)}
                    className="bg-white border border-sage-200 text-sage-700 font-bold px-4 py-2 rounded-xl text-xs"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-sage-700 mb-1">Farmer Full Name</label>
                  <input
                    type="text"
                    defaultValue={farmerProfile.name}
                    className="w-full p-2.5 rounded-xl border border-sage-200 bg-sage-50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-sage-700 mb-1">Aadhaar No.</label>
                    <input
                      type="text"
                      value={aadhaarNumber}
                      onChange={(e) => setAadhaarNumber(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-sage-200 bg-sage-50 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-sage-700 mb-1">Patta / Chitta Ref</label>
                    <input
                      type="text"
                      value={pattaNumber}
                      onChange={(e) => setPattaNumber(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-sage-200 bg-sage-50 font-mono"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-sage-50 border border-sage-200 space-y-2">
                  <span className="font-bold text-sage-800 block">Verification Enclosures:</span>
                  <label className="flex items-center gap-2 text-sage-700">
                    <input type="checkbox" defaultChecked className="accent-emerald-600" />
                    <span>Bank Passbook first page with IFSC code</span>
                  </label>
                  <label className="flex items-center gap-2 text-sage-700">
                    <input type="checkbox" defaultChecked className="accent-emerald-600" />
                    <span>Soil Health Card or VAO Adangal extract</span>
                  </label>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedSchemeForApply(null)}
                    className="px-4 py-2 font-semibold text-sage-600 rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-forest-800 hover:bg-forest-700 text-white font-bold px-5 py-2.5 rounded-xl"
                  >
                    Generate Application
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
