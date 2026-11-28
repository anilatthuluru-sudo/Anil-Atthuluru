import React, { useState } from 'react';
import {
  X,
  Mail,
  ExternalLink,
  FileText,
  GraduationCap,
  Award,
  Briefcase,
  HeartHandshake,
  Cloud,
  Lock,
} from 'lucide-react';
import type {
  ExperienceAnchor,
  RetailParkContent,
  StoreProjectNode,
} from '../types/retailPark';
import type { RetailParkDataState } from '../hooks/useRetailParkData';
import { getApprovedStoreMedia } from '../utils/mallLogic';
import { KfcSlabExhibit } from './KfcSlabExhibit';

export type DrawerSelection =
  | { type: 'store'; storeId: string }
  | { type: 'experience'; expId: string }
  | { type: 'academy' }
  | { type: 'community' }
  | { type: 'kiosk' }
  | null;

interface ZoneDetailDrawerProps {
  selection: DrawerSelection;
  content: RetailParkContent;
  dataState: RetailParkDataState;
  kfcSlabExplode: number;
  kfcActiveLayerIdx: number;
  onKfcExplodeChange: (v: number) => void;
  onKfcLayerSelect: (idx: number) => void;
  onOpenResume: () => void;
  onClose: () => void;
}

export const ZoneDetailDrawer: React.FC<ZoneDetailDrawerProps> = ({
  selection,
  content,
  dataState,
  kfcSlabExplode,
  kfcActiveLayerIdx,
  onKfcExplodeChange,
  onKfcLayerSelect,
  onOpenResume,
  onClose,
}) => {
  const [editMallName, setEditMallName] = useState(content.mall.name);
  const [editTagline, setEditTagline] = useState(content.mall.tagline);

  if (!selection) return null;

  const renderStore = (store: StoreProjectNode) => {
    const approvedMedia = getApprovedStoreMedia(store);
    return (
      <div className="space-y-5">
        <div
          className="p-4 text-white"
          style={{ backgroundColor: store.theme.primary }}
        >
          <p className="text-[11px] font-mono-tech text-white/80">
            {store.category} · {store.wing === 'west' ? 'West Promenade' : 'East Promenade'}
          </p>
          <h2 className="mt-1 text-3xl font-display font-semibold leading-tight">
            {store.brandName}
          </h2>
          <p className="mt-1 text-xs text-white/90 italic">{store.designCaption}</p>
        </div>

        <p className="text-[11px] text-[#5d584f] border-b border-[#181715]/10 pb-3">
          Stylised architectural theme inspired by brand mood — not a photograph of an actual
          project site. Missing per-store figures are explicitly marked [PLACEHOLDER].
        </p>

        {/* Flagship KFC Interactive Slab Waterproofing Exhibit */}
        {store.isFlagship && (
          <KfcSlabExhibit
            kfc={content.kfcFlagship}
            explodeAmount={kfcSlabExplode}
            activeLayerIdx={kfcActiveLayerIdx}
            onExplodeChange={onKfcExplodeChange}
            onSelectLayer={onKfcLayerSelect}
          />
        )}

        {/* Structured Case Panel Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="border border-[#181715]/12 bg-white p-3">
            <p className="text-[10px] font-mono-tech text-[#6b655c]">Store Area (Sqft)</p>
            <p className="mt-1 font-medium text-[#181715]">{store.sqft}</p>
          </div>
          <div className="border border-[#181715]/12 bg-white p-3">
            <p className="text-[10px] font-mono-tech text-[#6b655c]">City / Region</p>
            <p className="mt-1 font-medium text-[#181715]">{store.city}</p>
          </div>
          <div className="border border-[#181715]/12 bg-white p-3 sm:col-span-2">
            <p className="text-[10px] font-mono-tech text-[#6b655c]">Budget Context</p>
            <p className="mt-1 font-medium text-[#181715]">{store.budgetRange}</p>
          </div>
        </div>

        <div className="space-y-3 text-xs leading-relaxed text-[#2f2c28]">
          <div>
            <h3 className="text-sm font-semibold text-[#181715]">Project Scope</h3>
            <p className="mt-1">{store.scope}</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#181715]">My On-Site Role</h3>
            <p className="mt-1">{store.role}</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#181715]">Verified Outcome</h3>
            <p className="mt-1 font-medium text-[#156d49]">{store.outcome}</p>
          </div>
        </div>

        {/* Coordinated Trades & Site Documentation (Zero-Pill clean separators) */}
        <div className="border-t border-[#181715]/10 pt-3 space-y-2 text-xs">
          <div>
            <span className="font-semibold text-[#181715]">Trades Coordinated: </span>
            <span className="text-[#4a4640]">{store.tradesCoordinated.join(' · ')}</span>
          </div>
          <div>
            <span className="font-semibold text-[#181715]">Site Documentation: </span>
            <span className="text-[#4a4640]">{store.documentsDelivered.join(' · ')}</span>
          </div>
        </div>

        {/* Public-Approval-Gated Site Photos & Drawings Slot */}
        <div className="border border-[#181715]/12 bg-[#faf8f4] p-3.5 text-xs space-y-2">
          <div className="flex items-center gap-1.5 font-semibold text-[#181715]">
            <Lock className="w-3.5 h-3.5 text-[#6b655c]" />
            <span>Personal Site Photos & Drawings</span>
          </div>
          {approvedMedia.photos.length === 0 && approvedMedia.drawings.length === 0 ? (
            <p className="text-[#5e5950] leading-relaxed">
              [PLACEHOLDER] No site photos or drawings are cleared for public display yet (
              <span className="font-mono-tech">approved_for_public_use: false</span>). Update this
              store&apos;s JSON slot once client clearance is confirmed.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-1">
              {[...approvedMedia.photos, ...approvedMedia.drawings].map((item) => (
                <figure key={item.id} className="border border-[#181715]/10 bg-white p-1.5">
                  <img
                    src={item.url}
                    alt={item.caption}
                    referrerPolicy="no-referrer"
                    className="w-full h-24 object-cover"
                  />
                  <figcaption className="mt-1 text-[10px] text-[#555048]">
                    {item.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderExperience = (exp: ExperienceAnchor) => (
    <div className="space-y-5">
      <div className="p-4 text-white" style={{ backgroundColor: exp.accentHex }}>
        <p className="text-[11px] font-mono-tech text-white/80">
          Experience Wing · {exp.period}
        </p>
        <h2 className="mt-1 text-3xl font-display font-semibold">{exp.company}</h2>
        <p className="mt-0.5 text-xs text-white/90">
          {exp.role} · {exp.location}
        </p>
      </div>

      <div className="space-y-2.5">
        <h3 className="text-sm font-semibold text-[#181715] inline-flex items-center gap-1.5">
          <Briefcase className="w-4 h-4 text-[#1e3a5f]" />
          Key Delivery Responsibilities & Outcomes
        </h3>
        <ul className="space-y-2 text-xs text-[#312e29] leading-relaxed list-disc pl-4">
          {exp.highlights.map((h, i) => (
            <li key={i}>{h}</li>
          ))}
        </ul>
      </div>

      <div className="border-t border-[#181715]/10 pt-3 space-y-2 text-xs">
        <div>
          <span className="font-semibold text-[#181715]">Brands Executed: </span>
          <span className="text-[#4c4740]">{exp.keyBrands.join(' · ')}</span>
        </div>
        <div>
          <span className="font-semibold text-[#181715]">Cities / Regions: </span>
          <span className="text-[#4c4740]">{exp.cities.join(' · ')}</span>
        </div>
      </div>
    </div>
  );

  const renderAcademy = () => (
    <div className="space-y-5">
      <div className="bg-[#1e3a5f] p-4 text-white">
        <p className="text-[11px] font-mono-tech text-white/80">First Floor · West Gallery</p>
        <h2 className="mt-1 text-3xl font-display font-semibold">Academy & Credentials</h2>
        <p className="mt-0.5 text-xs text-white/90">
          Civil Engineering Education, Structural Analysis, Software & Certifications
        </p>
      </div>

      <div className="space-y-2.5">
        <h3 className="text-sm font-semibold text-[#181715] inline-flex items-center gap-1.5">
          <GraduationCap className="w-4 h-4 text-[#1e3a5f]" />
          Education
        </h3>
        <div className="space-y-2">
          {content.academy.education.map((edu) => (
            <div key={edu.id} className="border border-[#181715]/12 bg-white p-3 text-xs">
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#181715]">{edu.degree}</span>
                <span className="font-mono-tech font-semibold text-[#1e3a5f] whitespace-nowrap">
                  {edu.score}
                </span>
              </div>
              <p className="text-[#4b4740] mt-0.5">{edu.institution}</p>
              <p className="text-[11px] text-[#6d675e] mt-0.5">
                {edu.location} · {edu.period}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        <h3 className="text-sm font-semibold text-[#181715]">
          Structural Analysis Projects & Internship
        </h3>
        <div className="space-y-2">
          {content.academy.projectsAndInternships.map((proj) => (
            <div key={proj.id} className="border border-[#181715]/12 bg-white p-3 text-xs space-y-1">
              <p className="font-semibold text-[#181715]">{proj.title}</p>
              <p className="text-[11px] text-[#6b655c]">
                {proj.organization} · {proj.period}
              </p>
              <p className="font-mono-tech text-[11px] text-[#b85d2a]">
                Tools: {proj.tools.join(' · ')}
              </p>
              <p className="text-[#35322c] leading-relaxed pt-0.5">{proj.summary}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-[#181715] inline-flex items-center gap-1.5">
          <Award className="w-4 h-4 text-[#b85d2a]" />
          Certifications & Membership
        </h3>
        <ul className="divide-y divide-[#181715]/10 border border-[#181715]/12 bg-white text-xs">
          {content.academy.certifications.map((cert) => (
            <li key={cert.id} className="p-2.5 flex items-center justify-between gap-2">
              <span className="font-medium text-[#181715]">{cert.title}</span>
              <span className="font-mono-tech text-[11px] text-[#5e5950] shrink-0">
                {cert.issuer}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-[#181715]/10 pt-3 text-xs">
        <span className="font-semibold text-[#181715]">Software Proficiency: </span>
        <span className="font-mono-tech text-[#3f3c36]">
          {content.academy.software.join(' · ')}
        </span>
      </div>
    </div>
  );

  const renderCommunity = () => (
    <div className="space-y-5">
      <div className="bg-[#2e7d6b] p-4 text-white">
        <p className="text-[11px] font-mono-tech text-white/80">First Floor · East Gallery</p>
        <h2 className="mt-1 text-3xl font-display font-semibold">Community Zone</h2>
        <p className="mt-0.5 text-xs text-white/90">
          Leadership, Stakeholder Coordination & Volunteer Impact
        </p>
      </div>

      <div className="space-y-3">
        {content.community.map((item) => (
          <div key={item.id} className="border border-[#181715]/12 bg-white p-3.5 text-xs space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#181715] inline-flex items-center gap-1.5">
                  <HeartHandshake className="w-3.5 h-3.5 text-[#2e7d6b]" />
                  {item.role}
                </h3>
                <p className="text-[#4f4b44]">
                  {item.organization} · {item.location}
                </p>
              </div>
              <span className="font-mono-tech text-[10px] text-[#666057] whitespace-nowrap">
                {item.period}
              </span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-[#33302b] leading-relaxed">
              {item.highlights.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );

  const renderKiosk = () => (
    <div className="space-y-5">
      <div className="bg-[#181c24] p-4 text-white">
        <p className="text-[11px] font-mono-tech text-[#e5c68b]">
          Atrium Contact Kiosk · {content.profile.relocation}
        </p>
        <h2 className="mt-1 text-3xl font-display font-semibold">
          {content.profile.fullName}
        </h2>
        <p className="mt-0.5 text-xs text-white/85">{content.profile.title}</p>
      </div>

      <p className="text-xs leading-relaxed text-[#322f2a]">{content.profile.summary}</p>

      {/* Direct Recruiter Links (Email & LinkedIn only per confirmed privacy choice) */}
      <div className="space-y-2">
        <a
          href={`mailto:${content.profile.email}`}
          className="flex items-center justify-between border border-[#181715]/15 bg-white px-3.5 py-2.5 text-xs font-medium text-[#181715] hover:bg-[#faf8f4]"
        >
          <span className="inline-flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#b85d2a]" />
            {content.profile.email}
          </span>
          <ExternalLink className="w-3.5 h-3.5 text-[#6b655c]" />
        </a>
        <a
          href={content.profile.linkedinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between border border-[#181715]/15 bg-white px-3.5 py-2.5 text-xs font-medium text-[#181715] hover:bg-[#faf8f4]"
        >
          <span className="inline-flex items-center gap-2">
            <ExternalLink className="w-4 h-4 text-[#1e3a5f]" />
            {content.profile.linkedinDisplay}
          </span>
          <span className="text-[10px] font-mono-tech text-[#6b655c]">LinkedIn</span>
        </a>
        <button
          type="button"
          onClick={onOpenResume}
          className="w-full flex items-center justify-center gap-2 bg-[#181715] text-white px-4 py-2.5 text-xs font-semibold hover:bg-[#2d2b28]"
        >
          <FileText className="w-4 h-4" />
          Open Printable 2D Resume (PDF)
        </button>
      </div>

      <div className="border-t border-[#181715]/10 pt-3 space-y-2 text-xs">
        <div>
          <span className="font-semibold text-[#181715]">11 Cities Delivered: </span>
          <span className="text-[#4a4640]">{content.profile.cities.join(' · ')}</span>
        </div>
        <div>
          <span className="font-semibold text-[#181715]">Relocation: </span>
          <span className="text-[#4a4640]">{content.profile.relocation}</span>
        </div>
      </div>

      {/* Optional Owner Firestore Sync Bridge */}
      <div className="border border-[#181715]/12 bg-[#faf8f4] p-3.5 space-y-2.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-[#181715] inline-flex items-center gap-1.5">
            <Cloud className="w-3.5 h-3.5 text-[#1e3a5f]" />
            Optional Firestore Sync
          </span>
          <span className="font-mono-tech text-[10px] text-[#5d584f]">
            Source: {dataState.syncStatus === 'firestore-synced' ? 'JSON + Cloud' : 'Static JSON'}
          </span>
        </div>

        {!dataState.user ? (
          <button
            type="button"
            onClick={dataState.signInWithGoogle}
            disabled={dataState.isSyncing}
            className="w-full border border-[#181715]/20 bg-white px-3 py-2 text-xs font-medium text-[#181715] hover:bg-[#f2efe8]"
          >
            Owner Sign-In with Google (Optional Live Sync)
          </button>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-[#4c4842]">
              <span className="truncate">{dataState.user.email}</span>
              <button
                type="button"
                onClick={dataState.signOutUser}
                className="underline hover:text-[#181715]"
              >
                Sign out
              </button>
            </div>
            <label className="block">
              <span className="text-[10px] font-mono-tech text-[#5c574e]">Mall Signage Name</span>
              <input
                type="text"
                value={editMallName}
                onChange={(e) => setEditMallName(e.target.value)}
                maxLength={80}
                className="mt-1 w-full border border-[#181715]/20 bg-white px-2.5 py-1.5 text-xs text-[#181715]"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-mono-tech text-[#5c574e]">Entrance Tagline</span>
              <input
                type="text"
                value={editTagline}
                onChange={(e) => setEditTagline(e.target.value)}
                maxLength={60}
                className="mt-1 w-full border border-[#181715]/20 bg-white px-2.5 py-1.5 text-xs text-[#181715]"
              />
            </label>
            <button
              type="button"
              onClick={() => dataState.updateMallHeaderOverride(editMallName, editTagline)}
              disabled={dataState.isSyncing}
              className="w-full bg-[#1e3a5f] text-white px-3 py-1.5 text-xs font-semibold hover:bg-[#162d4b]"
            >
              {dataState.isSyncing ? 'Syncing...' : 'Update Live Signage'}
            </button>
          </div>
        )}
        {dataState.syncNotice && (
          <p className="text-[11px] text-[#1e3a5f]">{dataState.syncNotice}</p>
        )}
      </div>
    </div>
  );

  let body: React.ReactNode = null;
  if (selection.type === 'store') {
    const found = content.stores.find((s) => s.id === selection.storeId);
    if (found) body = renderStore(found);
  } else if (selection.type === 'experience') {
    const found = content.experienceAnchors.find((e) => e.id === selection.expId);
    if (found) body = renderExperience(found);
  } else if (selection.type === 'academy') {
    body = renderAcademy();
  } else if (selection.type === 'community') {
    body = renderCommunity();
  } else if (selection.type === 'kiosk') {
    body = renderKiosk();
  }

  return (
    <aside
      aria-label="Zone case details"
      className="fixed top-14 right-0 bottom-0 z-30 w-full sm:w-[440px] bg-[#f8f5ef] border-l border-[#181715]/15 flex flex-col shadow-xl"
    >
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#181715]/10 bg-white">
        <span className="text-[11px] font-mono-tech text-[#5e5950]">
          {content.mall.name} · Case Panel
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close case panel"
          className="p-1.5 text-[#181715] hover:bg-[#eee9e0]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto arch-scroll p-4">{body}</div>
    </aside>
  );
};
