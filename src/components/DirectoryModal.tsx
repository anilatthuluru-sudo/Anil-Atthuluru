import React from 'react';
import { X, Compass, MapPin } from 'lucide-react';
import type { ZoneId } from '../types/retailPark';
import { TELEPORT_LIST } from '../utils/mallLogic';

interface DirectoryModalProps {
  open: boolean;
  activeZone: ZoneId;
  onTeleport: (zoneId: ZoneId) => void;
  onClose: () => void;
}

const GROUPS: ('Overview' | 'Ground Floor Stores' | 'Experience Wing' | 'First Floor')[] = [
  'Overview',
  'Ground Floor Stores',
  'Experience Wing',
  'First Floor',
];

export const DirectoryModal: React.FC<DirectoryModalProps> = ({
  open,
  activeZone,
  onTeleport,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mall Directory Board"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] bg-[#f8f5ef] border border-[#181715]/20 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 bg-[#181c24] text-white">
          <div>
            <p className="text-[11px] font-mono-tech text-[#e5c68b]">
              Interactive Wayfinding · Tap to Teleport
            </p>
            <h2 className="text-2xl font-display font-semibold">Mall Directory Board</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close directory board"
            className="p-2 text-white/80 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto arch-scroll p-5 space-y-5">
          {GROUPS.map((group) => {
            const items = TELEPORT_LIST.filter((p) => p.group === group);
            return (
              <div key={group} className="space-y-2">
                <h3 className="text-xs font-mono-tech font-semibold text-[#5a554c] border-b border-[#181715]/10 pb-1">
                  {group}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {items.map((pose) => {
                    const isActive = pose.zoneId === activeZone;
                    const isKfc = pose.zoneId === 'store-kfc';
                    return (
                      <button
                        key={pose.zoneId}
                        type="button"
                        onClick={() => {
                          onTeleport(pose.zoneId);
                          onClose();
                        }}
                        className={`flex items-center justify-between gap-2 px-3.5 py-2.5 text-left border transition-colors ${
                          isActive
                            ? 'bg-[#181715] text-white border-[#181715]'
                            : isKfc
                              ? 'bg-[#9e1b1b]/8 text-[#181715] border-[#9e1b1b]/40 hover:bg-[#9e1b1b]/15'
                              : 'bg-white text-[#181715] border-[#181715]/15 hover:bg-[#f0ece3]'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <MapPin
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive
                                ? 'text-[#e5c68b]'
                                : isKfc
                                  ? 'text-[#9e1b1b]'
                                  : 'text-[#6c665c]'
                            }`}
                          />
                          <span className="text-xs font-medium truncate">{pose.label}</span>
                        </span>
                        <span
                          className={`font-mono-tech text-[10px] shrink-0 ${
                            isActive ? 'text-white/75' : 'text-[#6c665c]'
                          }`}
                        >
                          {pose.floor === 'first' ? '1F' : 'GF'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-5 py-3 bg-white border-t border-[#181715]/10 flex items-center justify-between text-[11px] text-[#5c574e]">
          <span className="inline-flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#b85d2a]" />
            Tip: Use WASD / Arrows on desktop or Tap-to-Move on mobile
          </span>
          <span className="font-mono-tech">14 Zones</span>
        </div>
      </div>
    </div>
  );
};
