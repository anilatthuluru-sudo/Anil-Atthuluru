import { useState } from 'react';
import {
  Compass,
  Eye,
  Layers,
  Pencil,
  X,
} from 'lucide-react';
import type {
  RenderMode,
  StoreProject,
  TourWaypointId,
} from '../types/portfolio';
import {
  formatScheduleVariance,
  getStoreTourWaypoints,
} from '../utils/portfolioMetrics';

interface ProjectSpecDrawerProps {
  project: StoreProject | null;
  activeWaypoint: TourWaypointId;
  renderMode: RenderMode;
  onSelectWaypoint: (waypoint: TourWaypointId) => void;
  onSetRenderMode: (mode: RenderMode) => void;
  onClose: () => void;
  onEditProject: (project: StoreProject) => void;
}

function ArchitecturalElevationFallback({ project }: { project: StoreProject }) {
  return (
    <div className="relative h-full w-full bg-[#1a1f28] flex flex-col justify-between p-4 text-[#e5e9f0]">
      <svg
        viewBox="0 0 360 180"
        className="w-full h-full opacity-90"
        role="img"
        aria-label={`${project.storeName} architectural elevation schematic`}
      >
        {/* Subtle technical grid */}
        <defs>
          <pattern id="archGrid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="360" height="180" fill="url(#archGrid)" />
        {/* Storefront Elevation Portal Lines */}
        <rect x="34" y="28" width="292" height="128" fill="none" stroke="#c9a568" strokeWidth="1.4" />
        <rect x="34" y="28" width="292" height="28" fill="rgba(201,165,104,0.14)" stroke="#c9a568" strokeWidth="1" />
        <rect x="132" y="64" width="96" height="92" fill="rgba(255,255,255,0.04)" stroke="#e2e8f0" strokeWidth="1.2" />
        <rect x="52" y="72" width="62" height="68" fill="none" stroke="rgba(226,232,240,0.6)" strokeWidth="1" />
        <rect x="246" y="72" width="62" height="68" fill="none" stroke="rgba(226,232,240,0.6)" strokeWidth="1" />
        {/* Dimension callouts */}
        <line x1="20" y1="28" x2="20" y2="156" stroke="#7dd3fc" strokeWidth="0.8" />
        <text x="14" y="96" fill="#7dd3fc" fontSize="8" fontFamily="IBM Plex Mono, monospace" transform="rotate(-90 14 96)" textAnchor="middle">
          {project.ceilingHeightM.toFixed(1)}m CLR
        </text>
        <text x="180" y="45" fill="#f8f5ef" fontSize="11" fontFamily="Cormorant Garamond, serif" letterSpacing="2" textAnchor="middle">
          {project.storeName.toUpperCase()}
        </text>
        <text x="180" y="170" fill="#94a3b8" fontSize="8" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">
          ELEVATION SECTION · {project.areaSqm} SQM · {project.baySlot.toUpperCase()}
        </text>
      </svg>
    </div>
  );
}

export function ProjectSpecDrawer({
  project,
  activeWaypoint,
  renderMode,
  onSelectWaypoint,
  onSetRenderMode,
  onClose,
  onEditProject,
}: ProjectSpecDrawerProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!project) return null;

  const waypoints = getStoreTourWaypoints(project.baySlot);
  const showImage = Boolean(project.renderImageUrl) && !imgFailed;

  return (
    <aside
      aria-label={`${project.storeName} project specifications and virtual tour`}
      className="fixed top-20 right-5 bottom-24 z-30 w-[min(410px,calc(100vw-2.5rem))] bg-[#f8f5ef] text-[#181715] border border-[#181715]/15 shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Architectural Render Header */}
      <div className="relative h-48 shrink-0 bg-[#1a1f28] overflow-hidden">
        {showImage ? (
          <img
            src={project.renderImageUrl}
            alt={`${project.storeName} completed commercial retail fit-out interior`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <ArchitecturalElevationFallback project={project} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

        <div className="absolute top-3 right-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEditProject(project)}
            aria-label={`Edit ${project.storeName} specifications`}
            className="h-9 px-3 bg-[#181715]/90 text-[#f8f5ef] border border-white/20 text-xs font-medium flex items-center gap-1.5 hover:bg-[#2a2723] transition-colors whitespace-nowrap shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit Spec</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project specification drawer"
            className="h-9 w-9 bg-[#181715]/90 text-[#f8f5ef] border border-white/20 flex items-center justify-center hover:bg-[#2a2723] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="absolute bottom-3 left-4 right-4 text-[#f8f5ef]">
          <p className="text-xs text-[#e5d2ae] tracking-wide">
            {project.mallLocation} · {project.completionYear}
          </p>
          <h2 className="font-display text-2xl font-semibold leading-tight mt-0.5">
            {project.storeName}
          </h2>
          <p className="text-xs text-white/80 mt-0.5">{project.brandCategory}</p>
        </div>
      </div>

      {/* Scrollable Specification & Tour Body */}
      <div className="flex-1 overflow-y-auto arch-scroll p-5 space-y-5">
        {/* Interactive Virtual Tour Camera Stops */}
        <section aria-labelledby="virtual-tour-heading">
          <div className="flex items-center justify-between mb-2.5">
            <h3 id="virtual-tour-heading" className="text-sm font-semibold text-[#181715] flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[#9c7840]" aria-hidden="true" />
              <span>Interactive Virtual Tour</span>
            </h3>
            <button
              type="button"
              onClick={() =>
                onSetRenderMode(renderMode === 'mep-xray' ? 'photoreal' : 'mep-xray')
              }
              className={`px-2.5 py-1 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                renderMode === 'mep-xray'
                  ? 'bg-[#181715] text-[#f8f5ef] border-[#181715]'
                  : 'bg-white text-[#181715] border-[#181715]/20 hover:border-[#9c7840]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{renderMode === 'mep-xray' ? 'Exit MEP X-Ray' : 'MEP X-Ray'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {waypoints.map((wp) => {
              const isActive = activeWaypoint === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => onSelectWaypoint(wp.id)}
                  className={`px-3 py-2 text-left text-xs font-medium border transition-colors ${
                    isActive
                      ? 'bg-[#181715] text-[#f8f5ef] border-[#181715]'
                      : 'bg-white text-[#2c2a27] border-[#181715]/15 hover:border-[#9c7840]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 whitespace-nowrap truncate">
                    <Eye className="w-3.5 h-3.5 shrink-0 opacity-75" aria-hidden="true" />
                    <span className="truncate">{wp.label}</span>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-[#5d5851]">
            {waypoints.find((w) => w.id === activeWaypoint)?.description} Use WASD or Arrow keys to
            walk freely inside the space.
          </p>
        </section>

        {/* Architectural & Delivery Metrics Grid (Tabular Figures) */}
        <section aria-labelledby="arch-metrics-heading" className="border-t border-[#181715]/10 pt-4">
          <h3 id="arch-metrics-heading" className="text-sm font-semibold text-[#181715] mb-3">
            Architectural &amp; Delivery Metrics
          </h3>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div className="border-b border-[#181715]/10 pb-2">
              <dt className="text-xs text-[#635e56]">Gross Floor Area</dt>
              <dd className="font-mono-tech text-base font-semibold text-[#181715] mt-0.5">
                {project.areaSqm.toLocaleString()} m²
              </dd>
            </div>
            <div className="border-b border-[#181715]/10 pb-2">
              <dt className="text-xs text-[#635e56]">Fit-Out CapEx</dt>
              <dd className="font-mono-tech text-base font-semibold text-[#181715] mt-0.5">
                ${project.capexUsdMillions.toFixed(2)}M
              </dd>
            </div>
            <div className="border-b border-[#181715]/10 pb-2">
              <dt className="text-xs text-[#635e56]">Site Duration</dt>
              <dd className="font-mono-tech text-base font-semibold text-[#181715] mt-0.5">
                {project.durationWeeks} weeks
              </dd>
            </div>
            <div className="border-b border-[#181715]/10 pb-2">
              <dt className="text-xs text-[#635e56]">Schedule Delivery</dt>
              <dd className="font-mono-tech text-base font-semibold text-[#2d6a4f] mt-0.5">
                {formatScheduleVariance(project.scheduleVarianceDays)}
              </dd>
            </div>
            <div className="border-b border-[#181715]/10 pb-2">
              <dt className="text-xs text-[#635e56]">Clear Ceiling Height</dt>
              <dd className="font-mono-tech text-base font-semibold text-[#181715] mt-0.5">
                {project.ceilingHeightM.toFixed(1)} m
              </dd>
            </div>
            <div className="border-b border-[#181715]/10 pb-2">
              <dt className="text-xs text-[#635e56]">Lighting Power Density</dt>
              <dd className="font-mono-tech text-base font-semibold text-[#181715] mt-0.5">
                {project.lightingDensityWm2.toFixed(1)} W/m²
              </dd>
            </div>
          </dl>
          <div className="mt-3 flex items-center justify-between text-xs text-[#524e47]">
            <span>Sustainability Benchmark</span>
            <span className="font-medium text-[#181715]">{project.sustainabilityRating}</span>
          </div>
        </section>

        {/* Detailed Specifications */}
        <section className="border-t border-[#181715]/10 pt-4 space-y-3.5">
          <div>
            <h4 className="text-xs font-semibold text-[#635e56]">Project Scope</h4>
            <p className="mt-1 text-sm leading-relaxed text-[#292622]">{project.scopeSummary}</p>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-[#635e56]">MEP &amp; Building Systems</h4>
            <p className="mt-1 text-sm leading-relaxed text-[#292622]">{project.mepSpecs}</p>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-[#635e56]">Bespoke Millwork &amp; Finishes</h4>
            <p className="mt-1 text-sm leading-relaxed text-[#292622]">{project.millworkSpecs}</p>
          </div>
        </section>
      </div>
    </aside>
  );
}
