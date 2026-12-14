'use client';

import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { useApp } from '../../../context/AppContext';
import { Complaint } from '../../../types';
import { StatusBadge, SeverityBadge } from '../../../components/ui/StatusBadge';
import { EmptyState } from '../../../components/ui/EmptyState';
import {
  HardHat,
  MapPin,
  Phone,
  Camera,
  CheckCircle2,
  Clock,
  Navigation,
  Send,
  UploadCloud,
  X,
  Wrench,
  Package,
} from 'lucide-react';

const REPAIR_PROOF_PRESETS = [
  'https://images.unsplash.com/photo-1508873696983-2df5293cb32b?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?w=800&auto=format&fit=crop&q=80',
];

export default function WorkerPage() {
  const { complaints, workers, updateComplaintByWorker, language } = useApp();

  const [activeWorkerId, setActiveWorkerId] = useState<string>(workers[0]?.id || 'WRK-01');
  const currentWorker = workers.find((w) => w.id === activeWorkerId) || workers[0];

  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'in_progress' | 'repaired'>('all');
  const [selectedTask, setSelectedTask] = useState<Complaint | null>(null);
  const [repairNotes, setRepairNotes] = useState('');
  const [materialInput, setMaterialInput] = useState('');
  const [materialsList, setMaterialsList] = useState<string[]>(['LED Driver 40W', 'Brass Joint']);
  const [selectedAfterPhoto, setSelectedAfterPhoto] = useState<string>(REPAIR_PROOF_PRESETS[0]);
  const [completedBanner, setCompletedBanner] = useState<string | null>(null);

  const myTasks = complaints.filter(
    (c) =>
      c.assignedWorker?.id === activeWorkerId ||
      (c.status !== 'verified' && !c.assignedWorker)
  );

  const filteredTasks = myTasks.filter((t) => {
    if (taskFilter === 'pending') return t.status === 'assigned' || t.status === 'reported';
    if (taskFilter === 'in_progress') return t.status === 'in_progress';
    if (taskFilter === 'repaired') return t.status === 'repaired';
    return true;
  });

  const handleStartWork = (complaint: Complaint) => {
    updateComplaintByWorker(
      complaint.id,
      'in_progress',
      'Technician arrived on site and commenced repair.'
    );
  };

  const handleOpenSubmitModal = (complaint: Complaint) => {
    setSelectedTask(complaint);
    setRepairNotes(
      complaint.repairNotes ||
        'Completed replacement of worn components and restored normal operation.'
    );
  };

  const handleAddMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!materialInput.trim()) return;
    setMaterialsList([...materialsList, materialInput.trim()]);
    setMaterialInput('');
  };

  const handleAfterPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) setSelectedAfterPhoto(ev.target.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitRepaired = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;

    const doneId = selectedTask.id;
    updateComplaintByWorker(
      doneId,
      'repaired',
      repairNotes,
      selectedAfterPhoto,
      materialsList
    );

    confetti({ particleCount: 80, spread: 65, origin: { y: 0.6 } });
    setSelectedTask(null);
    setCompletedBanner(doneId);
    setTimeout(() => setCompletedBanner(null), 5000);
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header & Worker Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sage-200 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold mb-1.5">
            <HardHat className="w-3.5 h-3.5" />
            <span>Field Maintenance Mobile Portal</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-900 tracking-tight">
            {language === 'ta' ? 'களப்பணியாளர் பணி பலகை' : 'Field Worker Task Board'}
          </h1>
          <p className="text-xs sm:text-sm text-sage-500 mt-0.5">
            {language === 'ta'
              ? 'ஒதுக்கப்பட்ட பணிகள், GPS வழிசெலுத்தல் மற்றும் பழுதுபார்த்த பின் புகைப்பட பதிவேற்றம்.'
              : 'Navigate to complaint sites, log spare parts, and submit after-repair photo proof.'}
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-sage-200 shadow-xs self-start sm:self-center">
          <span className="text-xs text-sage-500 font-semibold pl-1">Crew:</span>
          <select
            aria-label="Select active field worker"
            value={activeWorkerId}
            onChange={(e) => setActiveWorkerId(e.target.value)}
            className="text-xs font-bold text-forest-800 bg-sage-50 px-3 py-1.5 rounded-lg border border-sage-200 focus:outline-none"
          >
            {workers.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.specialization.split(' ')[0]})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Completion Confirmation Banner */}
      {completedBanner && (
        <div className="p-4 rounded-2xl bg-forest-800 text-white border border-forest-700 flex items-center justify-between gap-3 shadow-card animate-fade-up">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-limeaccent-400 text-forest-900 flex items-center justify-center flex-shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-limeaccent-300">
                {language === 'ta' ? 'பணி வெற்றிகரமாக முடிந்தது!' : `Work Order ${completedBanner} Marked as Repaired!`}
              </h4>
              <p className="text-xs text-sage-200">
                After-repair photo proof & materials list sent to Panchayat Officer for verification.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCompletedBanner(null)}
            className="p-1.5 rounded-lg hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Worker Profile Card */}
      <div className="rf-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src={currentWorker.avatar}
            alt={currentWorker.name}
            className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-600 shadow-xs"
          />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold text-sage-900">{currentWorker.name}</h3>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                On Duty
              </span>
            </div>
            <p className="text-xs text-emerald-700 font-semibold mt-0.5">
              {currentWorker.specialization}
            </p>
            <p className="text-[11px] text-sage-500 mt-0.5">{currentWorker.phone}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center text-xs">
          <div className="px-4 py-2.5 rounded-xl bg-sage-50 border border-sage-200">
            <span className="text-sage-500 block text-[10px] font-semibold">Assigned</span>
            <strong className="text-lg font-extrabold text-forest-800">{myTasks.length}</strong>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
            <span className="text-emerald-800 block text-[10px] font-semibold">Completed</span>
            <strong className="text-lg font-extrabold text-emerald-700">
              {currentWorker.completedTasks}
            </strong>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200">
            <span className="text-amber-800 block text-[10px] font-semibold">Rating</span>
            <strong className="text-lg font-extrabold text-amber-700">
              ★ {currentWorker.rating}
            </strong>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-base font-bold text-sage-900">
          {language === 'ta' ? 'ஒதுக்கப்பட்ட பணிகள்' : 'Assigned Work Orders'} ({filteredTasks.length})
        </h2>

        <div className="flex items-center bg-white p-1 rounded-xl border border-sage-200 text-xs font-bold overflow-x-auto">
          {[
            { id: 'all', label: 'All' },
            { id: 'pending', label: 'Pending' },
            { id: 'in_progress', label: 'In Progress' },
            { id: 'repaired', label: 'Submitted' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTaskFilter(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                taskFilter === tab.id
                  ? 'bg-forest-800 text-white'
                  : 'text-sage-600 hover:text-forest-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Task Cards */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="w-6 h-6 text-emerald-600" />}
          title="No work orders in this view"
          description="All assigned field tasks in this category are completed. Switch filter tabs or check back for new dispatches."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredTasks.map((task) => {
            const isRepaired = task.status === 'repaired';
            const isInProgress = task.status === 'in_progress';
            const isAssigned = task.status === 'assigned' || task.status === 'reported';

            return (
              <div
                key={task.id}
                className="rf-card p-5 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-forest-800 bg-sage-100 px-2.5 py-0.5 rounded-md border border-sage-200">
                          {task.id}
                        </span>
                        <SeverityBadge severity={task.severity} language={language} />
                      </div>
                      <h3 className="font-bold text-base text-sage-900 leading-snug pt-0.5">
                        {task.title}
                      </h3>
                    </div>
                    <StatusBadge status={task.status} language={language} />
                  </div>

                  <p className="text-xs text-sage-600 line-clamp-2 leading-relaxed">
                    {task.description}
                  </p>

                  <div className="relative h-40 rounded-xl overflow-hidden border border-sage-200 bg-forest-950">
                    <img
                      src={task.photoBefore}
                      alt={task.title}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 bg-forest-950/80 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg backdrop-blur-xs">
                      Before Repair Photo
                    </span>
                  </div>

                  <div className="p-3.5 bg-sage-50 rounded-xl text-xs space-y-2 border border-sage-200">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center text-sage-800 gap-1.5 font-semibold min-w-0">
                        <MapPin className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span className="truncate">
                          {task.location.address}, {task.location.village}
                        </span>
                      </div>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${task.location.lat},${task.location.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-sage-200 text-forest-800 font-bold text-[11px] hover:bg-sage-100 flex-shrink-0"
                      >
                        <Navigation className="w-3 h-3 text-emerald-600" />
                        <span>Navigate</span>
                      </a>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-sage-600 pt-1 border-t border-sage-200/70">
                      <span className="flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-sage-400" />
                        {task.reportedBy.name} ({task.reportedBy.phone})
                      </span>
                      <span className="font-mono text-[10px]">
                        {task.location.lat.toFixed(3)}, {task.location.lng.toFixed(3)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Mobile-first Large Touch Buttons */}
                <div className="pt-3 border-t border-sage-100">
                  {isAssigned && (
                    <button
                      type="button"
                      onClick={() => handleStartWork(task)}
                      className="w-full bg-amber-500 hover:bg-amber-600 text-forest-950 font-bold py-3 rounded-xl text-xs sm:text-sm shadow-xs flex items-center justify-center gap-2 transition-colors active:scale-[0.99]"
                    >
                      <Clock className="w-4 h-4" />
                      <span>{language === 'ta' ? 'வேலையைத் தொடங்கு' : 'Start Work'}</span>
                    </button>
                  )}

                  {isInProgress && (
                    <button
                      type="button"
                      onClick={() => handleOpenSubmitModal(task)}
                      className="w-full bg-forest-800 hover:bg-forest-700 text-white font-bold py-3 rounded-xl text-xs sm:text-sm shadow-xs flex items-center justify-center gap-2 transition-colors active:scale-[0.99]"
                    >
                      <Camera className="w-4 h-4 text-limeaccent-400" />
                      <span>
                        {language === 'ta'
                          ? 'பழுதுபார்த்த படம் பதிவேற்றி முடி'
                          : 'Upload After-Photo & Mark Repaired'}
                      </span>
                    </button>
                  )}

                  {isRepaired && (
                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-800 text-center text-xs font-bold flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Repair Submitted • Awaiting Officer Verification</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Repair Submission Modal */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 bg-forest-950/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-elevated max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 space-y-4 border border-sage-200 animate-fade-up">
            <div className="flex justify-between items-start border-b border-sage-100 pb-3">
              <div>
                <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1">
                  <Wrench className="w-3.5 h-3.5" />
                  Complete Work Order
                </span>
                <h3 className="text-base font-bold text-sage-900 mt-0.5">{selectedTask.title}</h3>
                <p className="text-xs text-sage-500 font-mono">{selectedTask.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                className="p-1.5 rounded-lg text-sage-400 hover:text-sage-800 hover:bg-sage-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitRepaired} className="space-y-4 text-xs">
              {/* After-Repair Photo Upload */}
              <div className="space-y-2">
                <label className="block font-bold text-sage-700">
                  After-Repair Photo Proof
                </label>
                <div className="flex items-start gap-3">
                  <div className="w-28 h-24 rounded-xl overflow-hidden border-2 border-emerald-600 flex-shrink-0 relative bg-forest-950">
                    <img
                      src={selectedAfterPhoto}
                      alt="Repaired Condition"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-0 inset-x-0 bg-forest-800/90 text-limeaccent-300 text-[10px] font-bold text-center py-0.5">
                      After Repair
                    </span>
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sage-100 hover:bg-sage-200 border border-sage-200 text-forest-800 font-bold cursor-pointer transition-colors">
                      <UploadCloud className="w-4 h-4 text-emerald-600" />
                      <span>Upload / Capture Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleAfterPhotoUpload}
                        className="hidden"
                      />
                    </label>
                    <div className="flex items-center gap-2">
                      {REPAIR_PROOF_PRESETS.map((p, idx) => (
                        <button
                          type="button"
                          key={idx}
                          onClick={() => setSelectedAfterPhoto(p)}
                          className={`w-11 h-10 rounded-lg overflow-hidden border-2 ${
                            selectedAfterPhoto === p
                              ? 'border-emerald-600 scale-105'
                              : 'border-sage-200 opacity-60 hover:opacity-100'
                          }`}
                        >
                          <img src={p} alt="Preset" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Repair Notes */}
              <div>
                <label className="block font-bold text-sage-700 mb-1">
                  Technical Repair Notes
                </label>
                <textarea
                  rows={3}
                  required
                  value={repairNotes}
                  onChange={(e) => setRepairNotes(e.target.value)}
                  placeholder="Describe components replaced and post-repair testing..."
                  className="w-full p-3 rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 text-xs"
                />
              </div>

              {/* Materials List */}
              <div className="space-y-2">
                <label className="font-bold text-sage-700 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Materials & Spare Parts Used</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {materialsList.map((m, i) => (
                    <span
                      key={i}
                      className="bg-sage-100 text-forest-800 px-2.5 py-1 rounded-lg border border-sage-200 text-[11px] font-semibold flex items-center gap-1.5"
                    >
                      {m}
                      <button
                        type="button"
                        onClick={() =>
                          setMaterialsList(materialsList.filter((_, idx) => idx !== i))
                        }
                        className="text-sage-500 hover:text-rose-600"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add spare item (e.g., 10m cable, PVC elbow)"
                    value={materialInput}
                    onChange={(e) => setMaterialInput(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-sage-200 bg-sage-50 text-xs focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddMaterial}
                    className="bg-sage-100 hover:bg-sage-200 text-forest-800 font-bold px-3.5 py-2 rounded-xl text-xs"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-sage-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTask(null)}
                  className="px-4 py-2 font-semibold text-sage-600 hover:text-sage-900 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs shadow-sm flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Mark as Repaired</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
