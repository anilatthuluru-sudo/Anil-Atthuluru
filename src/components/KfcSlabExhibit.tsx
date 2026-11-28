import React from 'react';
import { Layers, Clock, ShieldCheck } from 'lucide-react';
import type { KfcRecoveryCase } from '../types/retailPark';

interface KfcSlabExhibitProps {
  kfc: KfcRecoveryCase;
  explodeAmount: number;
  activeLayerIdx: number;
  onExplodeChange: (val: number) => void;
  onSelectLayer: (idx: number) => void;
}

export const KfcSlabExhibit: React.FC<KfcSlabExhibitProps> = ({
  kfc,
  explodeAmount,
  activeLayerIdx,
  onExplodeChange,
  onSelectLayer,
}) => {
  const activeLayer = kfc.slabLayers[activeLayerIdx] ?? kfc.slabLayers[2];
  const baselinePct = 100;
  const deliveredPct = Math.round((kfc.actualDeliveryDays / kfc.baselineDelayRiskDays) * 100);

  return (
    <section className="border border-[#181715]/15 bg-[#faf8f4] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181715]/10 pb-3">
        <div>
          <p className="text-[11px] font-mono-tech text-[#9e1b1b] font-semibold">
            Flagship Programme & Cost Recovery Exhibit
          </p>
          <h3 className="text-xl font-display font-semibold text-[#181715]">
            KFC Slab Waterproofing & 15-Day Recovery
          </h3>
        </div>
        <div className="flex items-center gap-1 border border-[#181715]/15 bg-white p-0.5">
          <button
            type="button"
            onClick={() => onExplodeChange(0)}
            className={`px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              explodeAmount < 0.5
                ? 'bg-[#181715] text-white'
                : 'text-[#4f4b44] hover:text-[#181715]'
            }`}
          >
            Assembled
          </button>
          <button
            type="button"
            onClick={() => onExplodeChange(1)}
            className={`px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              explodeAmount >= 0.5
                ? 'bg-[#9e1b1b] text-white'
                : 'text-[#4f4b44] hover:text-[#181715]'
            }`}
          >
            Exploded Layers
          </button>
        </div>
      </div>

      {/* 35-Day Delay Risk vs. 20-Day Delivery Visual Timeline */}
      <div className="space-y-2.5 bg-white border border-[#181715]/10 p-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#181715]">
            <Clock className="w-3.5 h-3.5 text-[#9e1b1b]" />
            Schedule Recovery Timeline
          </span>
          <span className="font-mono-tech text-xs font-semibold text-[#156d49]">
            {kfc.daysSaved} Days Saved · Within Budget
          </span>
        </div>

        <div className="space-y-2">
          <div>
            <div className="flex justify-between text-[11px] text-[#57534a] mb-1">
              <span>Initial Opening Delay Risk ({kfc.structureAgeYears}-Year-Old Mall Slab)</span>
              <span className="font-mono-tech font-semibold text-[#9e1b1b]">
                {kfc.baselineDelayRiskDays} days
              </span>
            </div>
            <div className="h-3 w-full bg-[#eee9e0]">
              <div
                className="h-full bg-[#9e1b1b]/80 transition-all duration-300"
                style={{ width: `${baselinePct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-[#57534a] mb-1">
              <span>Actual Waterproofing Execution Delivered</span>
              <span className="font-mono-tech font-semibold text-[#156d49]">
                {kfc.actualDeliveryDays} days
              </span>
            </div>
            <div className="h-3 w-full bg-[#eee9e0] flex">
              <div
                className="h-full bg-[#156d49] transition-all duration-300"
                style={{ width: `${deliveredPct}%` }}
              />
              <div
                className="h-full bg-[#156d49]/20 border-l border-dashed border-[#156d49]"
                style={{ width: `${100 - deliveredPct}%` }}
                title={`${kfc.daysSaved} days recovered`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Slab Cross-Section Layer Stack */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#181715]">
            <Layers className="w-3.5 h-3.5 text-[#1e3a5f]" />
            Interactive Slab Cross-Section (Top to Bottom)
          </span>
          <span className="text-[11px] text-[#615c53]">Tap any layer to inspect</span>
        </div>

        <div className="space-y-1.5">
          {[...kfc.slabLayers].reverse().map((layer) => {
            const origIdx = layer.order - 1;
            const selected = origIdx === activeLayerIdx;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => onSelectLayer(origIdx)}
                style={{
                  transform:
                    explodeAmount > 0
                      ? `translateY(${(4 - origIdx) * -2 * explodeAmount}px)`
                      : undefined,
                }}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-left border transition-all ${
                  selected
                    ? 'border-[#181715] bg-white shadow-xs'
                    : 'border-[#181715]/10 bg-white/70 hover:bg-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-4 h-4 shrink-0 border border-black/20"
                    style={{ backgroundColor: layer.colorHex }}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-medium text-[#181715] truncate">
                    {layer.order}. {layer.name}
                  </span>
                </span>
                <span className="font-mono-tech text-[10px] text-[#5e5950] whitespace-nowrap shrink-0">
                  {layer.thicknessMm}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Layer Engineering Readout */}
        <div className="bg-[#181c24] text-[#f8f5ef] p-3 text-xs space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold">{activeLayer.name}</span>
            <span className="font-mono-tech text-[10px] text-[#e5c68b]">
              Layer {activeLayer.order} / {kfc.slabLayers.length}
            </span>
          </div>
          <p className="text-[#d6d9e0] leading-relaxed">{activeLayer.materialNote}</p>
          <p className="text-[#e5c68b] text-[11px] pt-1">
            Engineering role: {activeLayer.engineeringRole}
          </p>
        </div>
      </div>

      {/* Cost Recovery Summary */}
      <div className="flex items-start gap-2.5 bg-white border border-[#181715]/10 p-3 text-xs text-[#3b3833]">
        <ShieldCheck className="w-4 h-4 text-[#156d49] shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-[#181715]">Vendor Negotiation & Cost Recovery</p>
          <p className="mt-0.5 leading-relaxed">{kfc.costRecovery}</p>
        </div>
      </div>
    </section>
  );
};
