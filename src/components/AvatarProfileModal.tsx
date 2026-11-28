import { useState, type FormEvent } from 'react';
import {
  Award,
  Briefcase,
  Check,
  Copy,
  Globe,
  Mail,
  MapPin,
  Send,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  CareerMilestone,
  Certification,
  PortfolioProfile,
  SkillCategory,
} from '../types/portfolio';
import type { PortfolioAggregateMetrics } from '../utils/portfolioMetrics';
import { validateInquiryInput } from '../utils/portfolioMetrics';
import { MANAGER_PORTRAIT_URL } from '../data/seedPortfolio';

interface AvatarProfileModalProps {
  open: boolean;
  profile: PortfolioProfile;
  metrics: PortfolioAggregateMetrics;
  certifications: Certification[];
  milestones: CareerMilestone[];
  isSignedIn: boolean;
  busyAction: string | null;
  actionMessage: string | null;
  actionError: string | null;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSubmitInquiry: (input: {
    senderName: string;
    organization: string;
    projectType: string;
    message: string;
  }) => Promise<boolean>;
  onOpenDatabase: () => void;
}

type ModalTab = 'skills' | 'certifications' | 'experience' | 'contact';

const SKILL_CATEGORIES: Array<'All' | SkillCategory> = [
  'All',
  'Fit-Out Delivery',
  'MEP & Technical',
  'Commercial & CapEx',
  'BIM & Codes',
];

export function AvatarProfileModal({
  open,
  profile,
  metrics,
  certifications,
  milestones,
  isSignedIn,
  busyAction,
  actionMessage,
  actionError,
  onClose,
  onSignIn,
  onSubmitInquiry,
  onOpenDatabase,
}: AvatarProfileModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('skills');
  const [skillFilter, setSkillFilter] = useState<'All' | SkillCategory>('All');
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Contact Inquiry Form State
  const [senderName, setSenderName] = useState('');
  const [organization, setOrganization] = useState('');
  const [projectType, setProjectType] = useState('Luxury Flagship Fit-Out');
  const [message, setMessage] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  if (!open) return null;

  const filteredSkills =
    skillFilter === 'All'
      ? profile.skills
      : profile.skills.filter((s) => s.category === skillFilter);

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(label);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  const handleInquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateInquiryInput({
      senderName,
      organization,
      projectType,
      message,
    });
    setFormErrors(validation.errors);
    if (!validation.valid) return;

    const ok = await onSubmitInquiry({
      senderName,
      organization,
      projectType,
      message,
    });
    if (ok) {
      setSenderName('');
      setOrganization('');
      setMessage('');
      setFormErrors({});
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[88vh] bg-[#f8f5ef] text-[#181715] border border-[#181715]/20 shadow-2xl flex flex-col overflow-hidden">
        {/* Executive Header Banner */}
        <div className="p-6 border-b border-[#181715]/10 bg-[#f2ede4] flex flex-col sm:flex-row sm:items-center gap-5 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close personal details popup"
            className="absolute top-4 right-4 h-9 w-9 border border-[#181715]/15 bg-white text-[#181715] flex items-center justify-center hover:bg-[#181715] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>

          {/* Manager Avatar Portrait */}
          <div className="h-24 w-24 shrink-0 border border-[#9c7840]/40 bg-[#272420] overflow-hidden">
            {!portraitFailed ? (
              <img
                src={MANAGER_PORTRAIT_URL}
                alt={`${profile.managerName}, ${profile.title}`}
                referrerPolicy="no-referrer"
                onError={() => setPortraitFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center font-display text-3xl text-[#f8f5ef]">
                {profile.managerName.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 pr-10">
            <p className="text-xs font-medium text-[#7c5e2f] tracking-wide">
              {profile.mallName} · Executive Dossier
            </p>
            <h2
              id="avatar-modal-title"
              className="font-display text-3xl font-semibold text-[#181715] leading-tight mt-0.5"
            >
              {profile.managerName}
            </h2>
            <p className="text-sm font-medium text-[#3b3732] mt-0.5">{profile.title}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5d5851]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#9c7840]" aria-hidden="true" />
                {profile.locationRegion}
              </span>
              <span aria-hidden="true">·</span>
              <span>{profile.availabilityStatus}</span>
            </div>
          </div>
        </div>

        {/* Aggregate Portfolio Proof Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-[#181715]/10 bg-white">
          <div className="px-5 py-3 border-r border-b sm:border-b-0 border-[#181715]/10">
            <p className="text-xs text-[#635e56]">Experience</p>
            <p className="font-mono-tech text-lg font-semibold text-[#181715]">
              {profile.yearsExperience}+ yrs
            </p>
          </div>
          <div className="px-5 py-3 sm:border-r border-b sm:border-b-0 border-[#181715]/10">
            <p className="text-xs text-[#635e56]">Delivered Area</p>
            <p className="font-mono-tech text-lg font-semibold text-[#181715]">
              {metrics.totalSqm.toLocaleString()} m²
            </p>
          </div>
          <div className="px-5 py-3 border-r border-[#181715]/10">
            <p className="text-xs text-[#635e56]">Active CapEx</p>
            <p className="font-mono-tech text-lg font-semibold text-[#181715]">
              ${metrics.totalCapexMillions.toFixed(1)}M
            </p>
          </div>
          <div className="px-5 py-3">
            <p className="text-xs text-[#635e56]">On-Time Handover</p>
            <p className="font-mono-tech text-lg font-semibold text-[#2d6a4f]">
              {profile.onTimeDeliveryRate}%
            </p>
          </div>
        </div>

        {/* Tab Bar */}
        <div
          role="tablist"
          aria-label="Personal dossier sections"
          className="flex items-center gap-1 px-6 pt-3 border-b border-[#181715]/10 bg-[#f8f5ef] overflow-x-auto"
        >
          {(
            [
              { id: 'skills', label: 'Interactive Skills', icon: SlidersHorizontal },
              { id: 'certifications', label: `Certifications (${certifications.length})`, icon: Award },
              { id: 'experience', label: 'Experience', icon: Briefcase },
              { id: 'contact', label: 'Contact & Brief', icon: Mail },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 border-b-2 transition-colors ${
                  active
                    ? 'border-[#181715] text-[#181715]'
                    : 'border-transparent text-[#635e56] hover:text-[#181715]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto arch-scroll p-6">
          {activeTab === 'skills' && (
            <div className="space-y-5">
              <p className="text-sm leading-relaxed text-[#302d28]">{profile.bio}</p>

              {/* Interactive Skill Category Filter Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                {SKILL_CATEGORIES.map((category) => {
                  const selected = skillFilter === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSkillFilter(category)}
                      className={`px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        selected
                          ? 'bg-[#181715] text-[#f8f5ef] border-[#181715]'
                          : 'bg-white text-[#3d3934] border-[#181715]/15 hover:border-[#9c7840]'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredSkills.map((skill) => (
                  <div
                    key={skill.id}
                    className="p-3.5 bg-white border border-[#181715]/10 flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#181715] leading-snug">
                          {skill.name}
                        </p>
                        <p className="text-xs text-[#6e685f] mt-0.5">
                          {skill.category} · {skill.projectsApplied} projects
                        </p>
                      </div>
                      <span className="font-mono-tech text-xs font-semibold text-[#7c5e2f] shrink-0">
                        {skill.proficiency}%
                      </span>
                    </div>
                    <div className="mt-3 h-1.5 w-full bg-[#e8e2d6] overflow-hidden">
                      <div
                        className="h-full bg-[#181715]"
                        style={{ width: `${Math.min(100, Math.max(0, skill.proficiency))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'certifications' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-[#5d5851]">
                  Synchronized in real time with the resume and portfolio database.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDatabase();
                  }}
                  className="text-xs font-semibold text-[#7c5e2f] hover:underline whitespace-nowrap shrink-0"
                >
                  Update Credentials
                </button>
              </div>
              {certifications.map((cert) => (
                <div
                  key={cert.id}
                  className="p-4 bg-white border border-[#181715]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#635e56]">
                      <span className="font-mono-tech font-semibold text-[#181715]">{cert.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{cert.issuer}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tech">{cert.issueYear}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#181715] mt-1">{cert.title}</h3>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p className="font-mono-tech text-xs text-[#524e47]">{cert.credentialId}</p>
                    <p className="text-xs font-medium text-[#2d6a4f] mt-0.5">{cert.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'experience' && (
            <div className="space-y-4">
              {milestones.map((ms) => (
                <article
                  key={ms.id}
                  className="p-4 bg-white border border-[#181715]/10 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#635e56]">
                    <span className="font-mono-tech font-medium text-[#7c5e2f]">{ms.period}</span>
                    <span>
                      {ms.location} · {ms.portfolioManagedUsd}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#181715]">{ms.role}</h3>
                  <p className="text-xs font-medium text-[#4a4640]">{ms.organization}</p>
                  <p className="text-sm text-[#302d28] leading-relaxed pt-1">{ms.highlight}</p>
                </article>
              ))}
            </div>
          )}

          {activeTab === 'contact' && (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
              {/* Direct Professional Channels */}
              <div className="md:col-span-2 space-y-4">
                <div className="p-4 bg-white border border-[#181715]/10 space-y-3">
                  <h3 className="text-sm font-semibold text-[#181715]">Direct Channels</h3>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#181715]/10">
                      <div className="min-w-0">
                        <p className="text-[#635e56]">LinkedIn</p>
                        <p className="font-medium text-[#181715] truncate">{profile.linkedinHandle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('linkedin', `https://${profile.linkedinHandle}`)}
                        aria-label="Copy LinkedIn URL"
                        className="h-8 w-8 border border-[#181715]/15 flex items-center justify-center hover:bg-[#181715] hover:text-white transition-colors shrink-0"
                      >
                        {copiedKey === 'linkedin' ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#181715]/10">
                      <div className="min-w-0">
                        <p className="text-[#635e56]">Portfolio Domain</p>
                        <p className="font-medium text-[#181715] truncate flex items-center gap-1">
                          <Globe className="w-3 h-3 text-[#9c7840] shrink-0" aria-hidden="true" />
                          <span className="truncate">{profile.portfolioUrl}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('web', `https://${profile.portfolioUrl}`)}
                        aria-label="Copy portfolio website URL"
                        className="h-8 w-8 border border-[#181715]/15 flex items-center justify-center hover:bg-[#181715] hover:text-white transition-colors shrink-0"
                      >
                        {copiedKey === 'web' ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    <div>
                      <p className="text-[#635e56]">Primary Hubs</p>
                      <p className="font-medium text-[#181715] mt-0.5">{profile.locationRegion}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Project Brief Submission Form */}
              <form onSubmit={handleInquirySubmit} className="md:col-span-3 space-y-3" noValidate>
                <h3 className="text-sm font-semibold text-[#181715]">Send a Fit-Out Project Brief</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="inq-name" className="block text-xs font-medium text-[#4a4640] mb-1">
                      Your Name
                    </label>
                    <input
                      id="inq-name"
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Elena Vance"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20 focus:outline-none focus:border-[#181715]"
                    />
                    {formErrors.senderName && (
                      <p className="text-xs text-[#b91c1c] mt-1">{formErrors.senderName}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="inq-org" className="block text-xs font-medium text-[#4a4640] mb-1">
                      Brand / Firm
                    </label>
                    <input
                      id="inq-org"
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Maison Valmont Retail"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20 focus:outline-none focus:border-[#181715]"
                    />
                    {formErrors.organization && (
                      <p className="text-xs text-[#b91c1c] mt-1">{formErrors.organization}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="inq-type" className="block text-xs font-medium text-[#4a4640] mb-1">
                    Project Scope
                  </label>
                  <select
                    id="inq-type"
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20 focus:outline-none focus:border-[#181715]"
                  >
                    <option value="Luxury Flagship Fit-Out">Luxury Flagship Fit-Out</option>
                    <option value="Multi-Mall Regional Rollout">Multi-Mall Regional Rollout</option>
                    <option value="F&B Concept Construction">F&amp;B Concept Construction</option>
                    <option value="MEP & Landlord RDD Advisory">MEP &amp; Landlord RDD Advisory</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="inq-msg" className="block text-xs font-medium text-[#4a4640] mb-1">
                    Space Metrics &amp; Target Handover
                  </label>
                  <textarea
                    id="inq-msg"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share target mall location, approximate floor area (m²), and expected opening quarter..."
                    className="w-full px-3 py-2 text-sm bg-white border border-[#181715]/20 focus:outline-none focus:border-[#181715]"
                  />
                  {formErrors.message && (
                    <p className="text-xs text-[#b91c1c] mt-1">{formErrors.message}</p>
                  )}
                </div>

                {actionMessage && <p className="text-xs font-medium text-[#2d6a4f]">{actionMessage}</p>}
                {actionError && <p className="text-xs font-medium text-[#b91c1c]">{actionError}</p>}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {isSignedIn ? (
                    <button
                      type="submit"
                      disabled={busyAction === 'inquiry'}
                      className="px-4 py-2 bg-[#181715] text-[#f8f5ef] text-xs font-semibold flex items-center gap-2 hover:bg-[#2c2924] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{busyAction === 'inquiry' ? 'Sending...' : 'Submit Brief'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="px-4 py-2 bg-[#181715] text-[#f8f5ef] text-xs font-semibold hover:bg-[#2c2924] transition-colors whitespace-nowrap shrink-0"
                    >
                      Sign in with Google to Submit Brief
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
