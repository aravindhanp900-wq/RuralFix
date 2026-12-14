'use client';

import React, { useState, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { useApp } from '../../../context/AppContext';
import { MandiPrice, WholesalerBuyer } from '../../../types';
import { WHOLESALE_BUYERS } from '../../../utils/mockData';
import { EmptyState } from '../../../components/ui/EmptyState';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Phone,
  ShieldCheck,
  Truck,
  Search,
  Sparkles,
  MapPin,
  X,
  Info,
  CheckCircle2,
} from 'lucide-react';

export default function MarketPage() {
  const { mandiPrices, language } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'nearby' | 'best_price'>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedBuyer, setSelectedBuyer] = useState<WholesalerBuyer | null>(null);
  const [detailCrop, setDetailCrop] = useState<MandiPrice | null>(null);
  const [chartCropId, setChartCropId] = useState<string>(mandiPrices[0]?.id || '');
  const [connectedState, setConnectedState] = useState(false);
  const [orderQuantity, setOrderQuantity] = useState('15 Quintals');

  const districts = useMemo(
    () => Array.from(new Set(mandiPrices.map((m) => m.district))),
    [mandiPrices]
  );

  const filteredMandi = mandiPrices.filter((m) => {
    const matchesSearch =
      m.crop.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.cropTamil.includes(searchQuery) ||
      m.market.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.district.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (selectedDistrict !== 'all' && m.district !== selectedDistrict) return false;
    if (activeFilter === 'nearby') return ['Thanjavur', 'Madurai', 'Erode'].includes(m.district);
    if (activeFilter === 'best_price') return m.trend === 'up';
    return true;
  });

  const activeChartCrop =
    mandiPrices.find((m) => m.id === chartCropId) || filteredMandi[0] || mandiPrices[0];

  const handleConnectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setConnectedState(true);
    confetti({ particleCount: 60, spread: 50, origin: { y: 0.6 } });
  };

  const getCropEmoji = (cropName: string) => {
    const name = cropName.toLowerCase();
    if (name.includes('paddy') || name.includes('rice') || name.includes('நெல்')) return '🌾';
    if (name.includes('turmeric') || name.includes('மஞ்சள்')) return '🟡';
    if (name.includes('tomato') || name.includes('தக்காளி')) return '🍅';
    if (name.includes('cotton') || name.includes('பருத்தி')) return '☁️';
    if (name.includes('sugarcane') || name.includes('கரும்பு')) return '🎋';
    return '🌱';
  };

  const handleFindBuyer = (crop: MandiPrice) => {
    const cropSimpleName = crop.crop.split('(')[0].trim();
    const matchingBuyer =
      WHOLESALE_BUYERS.find((b) =>
        b.cropsWanted.some((c) => c.toLowerCase().includes(cropSimpleName.toLowerCase()))
      ) || WHOLESALE_BUYERS[0];
    setSelectedBuyer(matchingBuyer);
    setConnectedState(false);
    const buyerSection = document.getElementById('buyers-section');
    if (buyerSection) buyerSection.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header Banner */}
      <div className="rf-hero-gradient rounded-3xl p-6 sm:p-8 text-white shadow-card border border-forest-700 relative overflow-hidden">
        <div className="absolute -right-12 -bottom-12 w-60 h-60 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-limeaccent-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{language === 'ta' ? 'நேரலை மண்டி நிலவரம்' : 'APMC Live Mandi Feeds'}</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {language === 'ta' ? 'மண்டி சந்தை விலைகள் & வியாபாரிகள்' : 'Mandi Market Prices & Direct Buyers'}
            </h1>
            <p className="text-xs sm:text-sm text-sage-200">
              {language === 'ta'
                ? 'இன்றைய பயிர் விலைகளை சரிபார்த்து, உங்கள் அருகில் உள்ள வாங்குபவர்களைக் கண்டறியவும்.'
                : 'Compare regional spot rates, inspect 7-day price trends, and connect directly with verified buyers.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 bg-white/10 border border-white/15 px-4 py-3 rounded-2xl self-start md:self-center">
            <span className="w-2.5 h-2.5 rounded-full bg-limeaccent-400 animate-pulse" />
            <div className="text-xs">
              <span className="block font-bold">Regulated Markets</span>
              <span className="text-sage-200 text-[11px]">Updated Today • 1 Qtl = 100 Kg</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="rf-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', en: 'All Crops', ta: 'அனைத்துப் பயிர்கள்' },
            { id: 'nearby', en: 'Nearby Mandis', ta: 'அருகில்' },
            { id: 'best_price', en: 'Rising Prices', ta: 'உயரும் விலை' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeFilter === tab.id
                  ? 'bg-forest-800 text-white'
                  : 'bg-sage-100 text-sage-700 hover:bg-sage-200'
              }`}
            >
              {language === 'ta' ? tab.ta : tab.en}
            </button>
          ))}

          <select
            aria-label="Filter by district"
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs font-semibold border border-sage-200 bg-sage-50 text-sage-800 focus:outline-none"
          >
            <option value="all">{language === 'ta' ? 'அனைத்து மாவட்டங்கள்' : 'All Districts'}</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-sage-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder={language === 'ta' ? 'பயிர் அல்லது மண்டி தேட...' : 'Search crop or mandi...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-2 text-sage-400 hover:text-sage-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Interactive 7-Day Trend Chart Section */}
      {activeChartCrop && (
        <div className="rf-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-sage-900">
                7-Day Price Trend: {language === 'ta' ? activeChartCrop.cropTamil : activeChartCrop.crop}
              </h2>
              <p className="text-xs text-sage-500">
                {activeChartCrop.market} ({activeChartCrop.district}) • Current ₹{activeChartCrop.pricePerQuintal}/Quintal
              </p>
            </div>

            <select
              aria-label="Select crop for trend chart"
              value={activeChartCrop.id}
              onChange={(e) => setChartCropId(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs font-bold border border-sage-200 bg-sage-50 text-forest-800 focus:outline-none"
            >
              {mandiPrices.map((m) => (
                <option key={m.id} value={m.id}>
                  {language === 'ta' ? m.cropTamil : m.crop.split('(')[0].trim()} ({m.district})
                </option>
              ))}
            </select>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activeChartCrop.history} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="mandiTrendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A36A" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#16A36A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6EEE7" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#65826B' }} axisLine={false} tickLine={false} />
                <YAxis
                  domain={['dataMin - 100', 'dataMax + 100']}
                  tickFormatter={(v) => `₹${v}`}
                  tick={{ fontSize: 11, fill: '#65826B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}/Qtl`, 'Price']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #DCE6DE', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="price" stroke="#123B2A" strokeWidth={2.5} fill="url(#mandiTrendGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Crop Price Cards */}
      {filteredMandi.length === 0 ? (
        <EmptyState
          title={language === 'ta' ? 'பயிர்கள் எதுவும் கிடைக்கவில்லை' : 'No matching crops found'}
          description="Try clearing your search keyword or switching district filters."
          actionLabel={language === 'ta' ? 'மீட்டமை' : 'Reset Filters'}
          onAction={() => {
            setSearchQuery('');
            setActiveFilter('all');
            setSelectedDistrict('all');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMandi.map((m) => {
            const isUp = m.trend === 'up';
            const isDown = m.trend === 'down';
            return (
              <div
                key={m.id}
                className="rf-card rf-card-interactive p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-sage-100 border border-sage-200 flex items-center justify-center text-xl">
                        {getCropEmoji(m.crop)}
                      </div>
                      <div>
                        <h3 className="font-bold text-base text-sage-900">
                          {language === 'ta' ? m.cropTamil : m.crop.split('(')[0].trim()}
                        </h3>
                        <p className="text-xs text-sage-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-emerald-600" />
                          <span>{m.market}</span>
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
                        isUp
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : isDown
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-sage-100 text-sage-700 border-sage-200'
                      }`}
                    >
                      {isUp && <TrendingUp className="w-3.5 h-3.5" />}
                      {isDown && <TrendingDown className="w-3.5 h-3.5" />}
                      {!isUp && !isDown && <Minus className="w-3.5 h-3.5" />}
                      <span>{m.priceChange24h > 0 ? `+₹${m.priceChange24h}` : `₹${m.priceChange24h}`}</span>
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-sage-50 border border-sage-200">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-extrabold text-forest-800 font-mono">
                        ₹{m.pricePerQuintal.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs text-sage-500 font-semibold">
                        {language === 'ta' ? '/ குவிண்டால்' : '/ Quintal'}
                      </span>
                    </div>
                    <p className="text-[11px] text-sage-500 mt-1">
                      Range: ₹{m.minPrice} – ₹{m.maxPrice} • {m.variety}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-sage-50/70 border border-sage-200 text-xs text-sage-700">
                    <strong className="text-forest-800 block text-[11px] mb-0.5">
                      {language === 'ta' ? 'விற்பனை ஆலோசனை:' : 'Selling Advisory:'}
                    </strong>
                    <p className="text-[11px] leading-relaxed">
                      {language === 'ta' ? m.bestTimeToSellTamil : m.bestTimeToSell}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-sage-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleFindBuyer(m)}
                    className="flex-1 bg-forest-800 hover:bg-forest-700 text-white font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-limeaccent-400" />
                    <span>{language === 'ta' ? 'வியாபாரிகள்' : 'Find Buyer'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailCrop(m)}
                    className="bg-sage-100 hover:bg-sage-200 text-forest-800 font-bold py-2.5 px-3 rounded-xl text-xs flex items-center gap-1 transition-colors"
                  >
                    <Info className="w-3.5 h-3.5" />
                    <span>{language === 'ta' ? 'விபரம்' : 'Trend'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Verified Buyers Section */}
      <div id="buyers-section" className="rf-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-sage-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sage-100 text-forest-800 flex items-center justify-center">
              <Truck className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-sage-900">
                {language === 'ta'
                  ? 'சரிபார்க்கப்பட்ட நேரடி கொள்முதல் வியாபாரிகள்'
                  : 'Verified Direct Buyers & Farmgate Pickup'}
              </h2>
              <p className="text-xs text-sage-500">Zero middlemen • Direct bank / UPI settlement</p>
            </div>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 self-start sm:self-center">
            {WHOLESALE_BUYERS.length} Verified Buyers
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {WHOLESALE_BUYERS.map((buyer) => (
            <div
              key={buyer.id}
              className={`p-4 rounded-2xl border flex flex-col justify-between space-y-3 transition-all ${
                selectedBuyer?.id === buyer.id
                  ? 'border-emerald-600 bg-emerald-50/40 ring-2 ring-emerald-600/20'
                  : 'border-sage-200 bg-sage-50/60'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-sage-900 flex items-center gap-1.5">
                      <span>{buyer.name}</span>
                      <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    </h3>
                    <p className="text-xs text-sage-500">{buyer.company}</p>
                  </div>
                  <span className="text-amber-700 font-bold text-xs bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                    ★ {buyer.rating}
                  </span>
                </div>

                <div className="text-xs text-sage-700 bg-white p-3 rounded-xl border border-sage-200 space-y-1">
                  <div className="flex items-center gap-1 text-sage-600">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <span>{buyer.location}</span>
                  </div>
                  <p className="text-emerald-700 font-bold">{buyer.offeredPriceBonus}</p>
                </div>

                <div className="flex flex-wrap gap-1">
                  {buyer.cropsWanted.map((c, i) => (
                    <span
                      key={i}
                      className="text-[10px] bg-white border border-sage-200 text-sage-700 px-2 py-0.5 rounded-md font-semibold"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedBuyer(buyer);
                  setConnectedState(false);
                }}
                className="w-full bg-forest-800 hover:bg-forest-700 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-limeaccent-400" />
                <span>Direct Connect & Pickup</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Modal: Crop Price Detail */}
      {detailCrop && (
        <div className="fixed inset-0 z-50 bg-forest-950/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-elevated max-w-lg w-full p-6 space-y-5 border border-sage-200 max-h-[90vh] overflow-y-auto animate-fade-up">
            <div className="flex justify-between items-start border-b border-sage-100 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-sage-900">
                  {language === 'ta' ? detailCrop.cropTamil : detailCrop.crop}
                </h3>
                <p className="text-xs text-sage-500">
                  {detailCrop.market} ({detailCrop.district})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailCrop(null)}
                className="p-1.5 rounded-lg text-sage-400 hover:text-sage-800 hover:bg-sage-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-sage-50 rounded-xl border border-sage-200">
                <span className="text-[10px] uppercase font-bold text-sage-400 block">Variety</span>
                <strong className="text-sage-900">{detailCrop.variety}</strong>
              </div>
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                <span className="text-[10px] uppercase font-bold text-emerald-700 block">Min – Max</span>
                <strong className="font-mono text-forest-800">
                  ₹{detailCrop.minPrice} – ₹{detailCrop.maxPrice}
                </strong>
              </div>
            </div>

            <div className="h-44 w-full bg-sage-50 p-3 rounded-2xl border border-sage-200">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={detailCrop.history}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE6DE" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#65826B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={['dataMin - 100', 'dataMax + 100']} tick={{ fontSize: 10, fill: '#65826B' }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="price" stroke="#16A36A" strokeWidth={2} fill="#16A36A" fillOpacity={0.18} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="p-3.5 rounded-xl bg-sage-50 border border-sage-200 text-xs text-sage-800">
              <strong className="text-forest-800 block mb-1">Selling Advisory</strong>
              <p>{language === 'ta' ? detailCrop.bestTimeToSellTamil : detailCrop.bestTimeToSell}</p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-sage-100">
              <button
                type="button"
                onClick={() => setDetailCrop(null)}
                className="px-4 py-2 bg-sage-100 text-sage-700 font-bold rounded-xl text-xs"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailCrop;
                  setDetailCrop(null);
                  handleFindBuyer(target);
                }}
                className="px-5 py-2 bg-forest-800 text-white font-bold rounded-xl text-xs"
              >
                Find Buyer Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Direct Buyer Connect */}
      {selectedBuyer && (
        <div className="fixed inset-0 z-50 bg-forest-950/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-elevated max-w-md w-full p-6 space-y-4 border border-sage-200 animate-fade-up">
            <div className="flex justify-between items-start border-b border-sage-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
                  Direct Buyer Connect
                </span>
                <h3 className="text-base font-bold text-sage-900 mt-0.5">{selectedBuyer.name}</h3>
                <p className="text-xs text-sage-500">
                  {selectedBuyer.company} • {selectedBuyer.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBuyer(null)}
                className="p-1.5 rounded-lg text-sage-400 hover:text-sage-800 hover:bg-sage-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {connectedState ? (
              <div className="p-6 text-center space-y-3 bg-emerald-50 rounded-2xl border border-emerald-200">
                <div className="w-12 h-12 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-forest-900">
                  Farmgate Pickup Request Sent!
                </h4>
                <p className="text-xs text-sage-700 leading-relaxed">
                  {selectedBuyer.name} will contact you within 2 hours to confirm truck pickup and spot payment.
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedBuyer(null)}
                  className="bg-forest-800 text-white font-bold px-6 py-2 rounded-xl text-xs"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleConnectSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-sage-700 mb-1">Crop Lot Quantity</label>
                  <input
                    type="text"
                    value={orderQuantity}
                    onChange={(e) => setOrderQuantity(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-sage-200 bg-sage-50 font-semibold"
                  />
                </div>
                <div className="p-3.5 rounded-xl bg-sage-50 border border-sage-200 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sage-500">Verified Contact:</span>
                    <span className="font-mono font-bold text-sage-900">{selectedBuyer.contactPhone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sage-500">Logistics:</span>
                    <span className="font-bold text-emerald-700">Farmgate Pickup Included</span>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedBuyer(null)}
                    className="px-4 py-2 font-semibold text-sage-600 rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-forest-800 hover:bg-forest-700 text-white font-bold px-5 py-2.5 rounded-xl"
                  >
                    Send Pickup Request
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
