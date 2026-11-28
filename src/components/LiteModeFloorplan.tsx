import React, { useState } from 'react';
import { Layers, Eye, FileText, Box, MapPin } from 'lucide-react';
import type { FloorLevel, RetailParkContent, StoreProjectNode } from '../types/retailPark';
import { KfcSlabExhibit } from './KfcSlabExhibit';
import type { DrawerSelection } from './ZoneDetailDrawer';

interface LiteModeFloorplanProps {
  content: RetailParkContent;
  xrayEnabled: boolean;
  kfcSlabExplode: number;
  kfcActiveLayerIdx: number;
  onToggleXray: () => void;
  onKfcExplodeChange: (v: number) => void;
  onKfcLayerSelect: (idx: number) => void;
  onSelectDrawer: (sel: DrawerSelection) => void;
  onSwitchTo3d: () => void;
  onOpenResume: () => void;
}

export const LiteModeFloorplan: React.FC<LiteModeFloorplanProps> = ({
  content,
  xrayEnabled,
  kfcSlabExplode,
  kfcActiveLayerIdx,
  onToggleXray,
  onKfcExplodeChange,
  onKfcLayerSelect,
  onSelectDrawer,
  onSwitchTo3d,
  onOpenResume,
}) => {
  const [floor, setFloor] = useState<FloorLevel>('ground');

  const westStores = content.stores.filter((s) => s.wing === 'west');
  const eastStores = content.stores.filter((s) => s.wing === 'east');

  const renderStoreCard = (store: StoreProjectNode) => (
    <button
      key={store.id}
      type="button"
      onClick={() => onSelectDrawer({ type: 'store', storeId: store.id })}
      className={`text-left border p-3.5 transition-colors bg-white hover:bg-[#faf8f4] ${
        store.isFlagship ? 'border-[#9e1b1b]/50' : 'border-[#181715]/15'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-sm text-[#181715]">
          {store.brandName}
          {store.isFlagship ? ' · Flagship' : ''}
        </span>
        <span
          className="w-3 h-3 shrink-0"
          style={{ backgroundColor: store.theme.primary }}
          aria-hidden="true"
        />
      </div>
      <p className="text-[11px] text-[#5e5950] mt-0.5 italic">{store.designCaption}</p>
      <p className="text-xs text-[#312e29] mt-2 line-clamp-2 leading-relaxed">{store.outcome}</p>
      <p className="text-[10px] font-mono-tech text-[#6c665c] mt-2">
        {store.category} · Inspect Case Panel
      </p>
    </button>
  );

  return (
    <div
      className="h-full overflow-y-auto arch-scroll bg-[#f4f1ea] pt-16 pb-12 px-4 sm:px-8"
      data-testid="lite-mode-floorplan"
    >
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Bar */}
        <header className="border border-[#181715]/15 bg-white p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono-tech text-[#b85d2a] font-semibold">
              Lite Mode · Interactive Architectural Floorplan
            </p>
            <h1 className="text-3xl font-display font-semibold text-[#181715] mt-0.5">
              {content.mall.name}
            </h1>
            <p className="text-xs text-[#544f47] mt-1">
              {content.profile.fullName} · {content.profile.title} · {content.profile.relocation}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSwitchTo3d}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#181715]/20 bg-white text-[#181715] hover:bg-[#f6f3ec] whitespace-nowrap"
            >
              <Box className="w-3.5 h-3.5" />
              Launch 3D Mall
            </button>
            <button
              type="button"
              onClick={onOpenResume}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#181715] text-white hover:bg-[#2d2b28] whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              Printable 2D Resume
            </button>
          </div>
        </header>

        {/* 3 Headline Proof Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {content.profile.headlineMetrics.map((m) => (
            <div key={m.value} className="border border-[#181715]/15 bg-white p-4">
              <p className="font-mono-tech text-2xl font-semibold text-[#181715]">{m.value}</p>
              <p className="text-xs font-semibold text-[#b85d2a] mt-1">{m.label}</p>
              <p className="text-[11px] text-[#5c574e] mt-0.5">{m.sublabel}</p>
            </div>
          ))}
        </div>

        {/* Floor & X-Ray Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#181715]/12 pb-3">
          <div className="flex items-center gap-1 border border-[#181715]/15 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setFloor('ground')}
              className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                floor === 'ground'
                  ? 'bg-[#181715] text-white'
                  : 'text-[#4d4840] hover:text-[#181715]'
              }`}
            >
              Ground Floor · 8 Project Stores & Experience
            </button>
            <button
              type="button"
              onClick={() => setFloor('first')}
              className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                floor === 'first'
                  ? 'bg-[#181715] text-white'
                  : 'text-[#4d4840] hover:text-[#181715]'
              }`}
            >
              First Floor (1F) · Academy & Community
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleXray}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border whitespace-nowrap ${
              xrayEnabled
                ? 'bg-[#0e1522] text-white border-[#38bdf8]'
                : 'bg-white text-[#181715] border-[#181715]/20 hover:bg-[#faf8f4]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Behind the Walls: {xrayEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Behind the Walls Trade Schematic Legend (when enabled) */}
        {xrayEnabled && (
          <div className="bg-[#0f1623] text-[#f4f6fa] border border-[#38bdf8]/40 p-4 space-y-2 text-xs">
            <p className="font-mono-tech text-[#38bdf8] font-semibold">
              Behind the Walls · Coordinated Site Trade Routes
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-1">
              {[
                { color: '#38bdf8', name: 'MEP · HVAC', desc: 'Plenum ducts to all 8 bays' },
                { color: '#f59e0b', name: 'MEP · Electrical & VM', desc: 'Lighting & signage busways' },
                { color: '#ef4444', name: 'MEP · Fire & QSR', desc: 'Sprinkler mains & wet risers' },
                { color: '#10b981', name: 'Fire Exits & Stairs', desc: 'North/South egress corridors' },
                { color: '#818cf8', name: 'Civil & Finishes', desc: 'Slab, waterproofing, joinery' },
              ].map((t) => (
                <div key={t.name} className="border border-white/15 bg-white/5 p-2.5">
                  <div className="flex items-center gap-2 font-semibold">
                    <span
                      className="w-2.5 h-2.5 shrink-0"
                      style={{ backgroundColor: t.color }}
                      aria-hidden="true"
                    />
                    <span>{t.name}</span>
                  </div>
                  <p className="text-[11px] text-white/75 mt-1">{t.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Interactive Architectural Floorplan Grid */}
        {floor === 'ground' ? (
          <div className="space-y-6">
            {/* Experience Wing Anchors */}
            <div className="space-y-2">
              <h2 className="text-xs font-mono-tech font-semibold text-[#5b564d]">
                NORTH PLAZA · EXPERIENCE WING ANCHORS
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {content.experienceAnchors.map((exp) => (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => onSelectDrawer({ type: 'experience', expId: exp.id })}
                    className="text-left border border-[#181715]/15 bg-white p-4 hover:bg-[#faf8f4]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-lg font-display font-semibold text-[#181715]">
                        {exp.company}
                      </span>
                      <span className="font-mono-tech text-[11px] text-[#5e5950]">{exp.period}</span>
                    </div>
                    <p className="text-xs text-[#4f4b44] mt-0.5">
                      {exp.role} · {exp.location}
                    </p>
                    <p className="text-xs text-[#2d2b28] mt-2 line-clamp-2">{exp.highlights[0]}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Dual Promenade Store Blueprint */}
            <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-stretch">
              <div className="lg:col-span-5 space-y-2.5">
                <h2 className="text-xs font-mono-tech font-semibold text-[#5b564d]">
                  WEST PROMENADE (4 PROJECT STORES)
                </h2>
                <div className="grid grid-cols-1 gap-2.5">{westStores.map(renderStoreCard)}</div>
              </div>

              <div className="lg:col-span-1 flex lg:flex-col items-center justify-center border border-dashed border-[#181715]/20 bg-[#ebe6dc]/60 p-3 text-center">
                <MapPin className="w-4 h-4 text-[#b85d2a] shrink-0" />
                <span className="text-[10px] font-mono-tech text-[#575249] lg:mt-2 ml-2 lg:ml-0">
                  CONCOURSE SPINE
                </span>
              </div>

              <div className="lg:col-span-5 space-y-2.5">
                <h2 className="text-xs font-mono-tech font-semibold text-[#5b564d]">
                  EAST PROMENADE (4 PROJECT STORES)
                </h2>
                <div className="grid grid-cols-1 gap-2.5">{eastStores.map(renderStoreCard)}</div>
              </div>
            </div>

            {/* Direct Flagship KFC Interactive Exhibit */}
            <KfcSlabExhibit
              kfc={content.kfcFlagship}
              explodeAmount={kfcSlabExplode}
              activeLayerIdx={kfcActiveLayerIdx}
              onExplodeChange={onKfcExplodeChange}
              onSelectLayer={onKfcLayerSelect}
            />

            {/* Atrium Kiosk Trigger */}
            <div className="border border-[#181715]/15 bg-[#181c24] text-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono-tech text-[#e5c68b]">SOUTH ENTRANCE · GRAND ATRIUM</p>
                <p className="text-sm font-medium mt-0.5">
                  Contact Kiosk · {content.profile.email} · {content.profile.linkedinDisplay}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectDrawer({ type: 'kiosk' })}
                className="px-4 py-2 text-xs font-semibold bg-[#f8f5ef] text-[#181715] hover:bg-white whitespace-nowrap"
              >
                Open Contact Kiosk
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-[#181715]/15 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-display font-semibold text-[#181715]">
                  Academy Gallery (1F West)
                </h2>
                <Layers className="w-4 h-4 text-[#1e3a5f]" />
              </div>
              <ul className="space-y-2 text-xs text-[#312e29]">
                {content.academy.education.map((e) => (
                  <li key={e.id} className="border-b border-[#181715]/8 pb-2">
                    <span className="font-semibold">{e.degree}</span> — {e.institution} (
                    <span className="font-mono-tech">{e.score}</span>)
                  </li>
                ))}
              </ul>
              <p className="text-xs text-[#4f4b44]">
                Certifications: {content.academy.certifications.map((c) => c.title).join(' · ')}
              </p>
              <button
                type="button"
                onClick={() => onSelectDrawer({ type: 'academy' })}
                className="px-3.5 py-2 text-xs font-semibold bg-[#1e3a5f] text-white hover:bg-[#162c49]"
              >
                Inspect Full Academy & Projects
              </button>
            </div>

            <div className="border border-[#181715]/15 bg-white p-5 space-y-3">
              <h2 className="text-2xl font-display font-semibold text-[#181715]">
                Community Zone (1F East)
              </h2>
              <ul className="space-y-2 text-xs text-[#312e29]">
                {content.community.map((c) => (
                  <li key={c.id} className="border-b border-[#181715]/8 pb-2">
                    <span className="font-semibold">{c.role}</span> · {c.organization} (
                    {c.period})
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => onSelectDrawer({ type: 'community' })}
                className="px-3.5 py-2 text-xs font-semibold bg-[#2e7d6b] text-white hover:bg-[#236355]"
              >
                Inspect Community Leadership
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
