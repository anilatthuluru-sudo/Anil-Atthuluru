import React from 'react';
import { Printer, ArrowLeft, Map, Mail, ExternalLink } from 'lucide-react';
import type { RetailParkContent } from '../types/retailPark';
import { trackAnalyticsEvent } from '../utils/mallLogic';

interface PrintableResumeViewProps {
  content: RetailParkContent;
  onReturnTo3d: () => void;
  onOpenLite: () => void;
}

export const PrintableResumeView: React.FC<PrintableResumeViewProps> = ({
  content,
  onReturnTo3d,
  onOpenLite,
}) => {
  const handlePrint = () => {
    trackAnalyticsEvent('resume_print_pdf');
    window.print();
  };

  return (
    <div
      className="h-full overflow-y-auto arch-scroll bg-[#efece6] print:bg-white print:overflow-visible"
      data-testid="printable-2d-resume"
    >
      {/* Utility Toolbar — hidden when printing to PDF */}
      <div className="print:hidden sticky top-0 z-20 bg-[#181c24] text-white px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onReturnTo3d}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/85 hover:text-white whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to 3D Mall
          </button>
          <span className="text-white/30" aria-hidden="true">
            |
          </span>
          <button
            type="button"
            onClick={onOpenLite}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/85 hover:text-white whitespace-nowrap"
          >
            <Map className="w-3.5 h-3.5" />
            Lite Floorplan
          </button>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-[#f8f5ef] text-[#181715] hover:bg-white whitespace-nowrap"
        >
          <Printer className="w-3.5 h-3.5" />
          Print / Save PDF
        </button>
      </div>

      {/* Printable A4 / Letter Editorial Resume Sheet */}
      <article className="max-w-4xl mx-auto my-6 print:my-0 bg-white border border-[#181715]/15 print:border-0 p-6 sm:p-10 print:p-0 text-[#181715] space-y-6">
        {/* Header — Email & LinkedIn only (no public phone number per confirmed choice) */}
        <header className="border-b border-[#181715]/15 pb-5 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
            <h1 className="text-4xl font-display font-bold tracking-tight">
              {content.profile.fullName}
            </h1>
            <span className="text-xs font-mono-tech text-[#5e5950]">
              Open to Relocation: {content.profile.relocation}
            </span>
          </div>
          <p className="text-sm font-semibold text-[#1e3a5f]">{content.profile.title}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4a4640] pt-1">
            <a
              href={`mailto:${content.profile.email}`}
              className="inline-flex items-center gap-1 hover:text-[#181715] underline"
            >
              <Mail className="w-3.5 h-3.5 text-[#b85d2a]" />
              {content.profile.email}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={content.profile.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#181715] underline"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#1e3a5f]" />
              {content.profile.linkedinDisplay}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={content.mall.deployUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#181715] underline"
            >
              {content.mall.deployUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}
            </a>
          </div>
          <p className="text-[11px] text-[#666057]">
            States Delivered: {content.profile.states.join(' · ')}
          </p>
        </header>

        {/* Headline Proof Row */}
        <section aria-label="Headline delivery numbers" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {content.profile.headlineMetrics.map((m) => (
            <div key={m.value} className="border border-[#181715]/12 bg-[#faf8f4] p-3">
              <p className="font-mono-tech text-lg font-semibold text-[#181715]">{m.value}</p>
              <p className="text-xs font-medium text-[#1e3a5f]">{m.label}</p>
              <p className="text-[11px] text-[#5e5950]">{m.sublabel}</p>
            </div>
          ))}
        </section>

        {/* Professional Summary */}
        <section className="space-y-1.5">
          <h2 className="text-sm font-mono-tech font-semibold text-[#1e3a5f] border-b border-[#181715]/10 pb-1">
            SUMMARY
          </h2>
          <p className="text-xs sm:text-[13px] leading-relaxed text-[#2c2925]">
            {content.profile.summary}
          </p>
        </section>

        {/* Work Experience */}
        <section className="space-y-4">
          <h2 className="text-sm font-mono-tech font-semibold text-[#1e3a5f] border-b border-[#181715]/10 pb-1">
            WORK EXPERIENCE
          </h2>
          {content.experienceAnchors.map((exp) => (
            <div key={exp.id} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#181715]">
                  {exp.role} · {exp.company}
                </h3>
                <span className="font-mono-tech text-xs text-[#5d584f]">
                  {exp.location} · {exp.period}
                </span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed text-[#2e2b26]">
                {exp.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
              <p className="text-[11px] text-[#565148] pt-0.5">
                <span className="font-semibold text-[#181715]">Brands:</span>{' '}
                {exp.keyBrands.join(' · ')}
              </p>
            </div>
          ))}
          <p className="text-xs text-[#4a4640]">
            <span className="font-semibold text-[#181715]">11 Cities Delivered:</span>{' '}
            {content.profile.cities.join(', ')}
          </p>
        </section>

        {/* Flagship KFC Programme & Cost Recovery */}
        <section className="border border-[#9e1b1b]/25 bg-[#fdf8f6] p-4 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-mono-tech font-semibold text-[#9e1b1b]">
              FLAGSHIP PROGRAMME RECOVERY — KFC
            </h2>
            <span className="font-mono-tech text-xs font-semibold text-[#156d49]">
              35-Day Delay Risk → 20-Day Delivery (15 Days Saved)
            </span>
          </div>
          <p className="text-xs text-[#2f2c27] leading-relaxed">{content.kfcFlagship.rootCause}</p>
          <p className="text-xs text-[#2f2c27] leading-relaxed">
            {content.kfcFlagship.engineeringSolution} {content.kfcFlagship.costRecovery}
          </p>
        </section>

        {/* Trades, Documentation, Technical Skills & Software */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <h2 className="text-sm font-mono-tech font-semibold text-[#1e3a5f] border-b border-[#181715]/10 pb-1">
              TRADES, DOCUMENTATION & SOFTWARE
            </h2>
            <p className="text-xs text-[#2f2c27]">
              <span className="font-semibold">Trades Coordinated:</span>{' '}
              {content.profile.trades.join(' · ')}
            </p>
            <p className="text-xs text-[#2f2c27]">
              <span className="font-semibold">Site Documentation:</span>{' '}
              {content.profile.documents.join(' · ')}
            </p>
            <p className="text-xs text-[#2f2c27]">
              <span className="font-semibold">Software:</span>{' '}
              {content.profile.software.join(' · ')}
            </p>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-sm font-mono-tech font-semibold text-[#1e3a5f] border-b border-[#181715]/10 pb-1">
              TECHNICAL SKILLS
            </h2>
            <ul className="list-disc pl-5 text-xs text-[#2f2c27] space-y-0.5">
              {content.profile.technicalSkills.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Education & Structural Projects */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <h2 className="text-sm font-mono-tech font-semibold text-[#1e3a5f] border-b border-[#181715]/10 pb-1">
              EDUCATION
            </h2>
            {content.academy.education.map((edu) => (
              <div key={edu.id} className="text-xs">
                <div className="flex justify-between gap-2 font-semibold">
                  <span>{edu.degree}</span>
                  <span className="font-mono-tech text-[#1e3a5f]">{edu.score}</span>
                </div>
                <p className="text-[#4c4740]">
                  {edu.institution} · {edu.location} · {edu.period}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-mono-tech font-semibold text-[#1e3a5f] border-b border-[#181715]/10 pb-1">
              CERTIFICATIONS & MEMBERSHIP
            </h2>
            <ul className="list-disc pl-5 text-xs text-[#2f2c27] space-y-1">
              {content.academy.certifications.map((c) => (
                <li key={c.id}>
                  <span className="font-medium">{c.title}</span> — {c.issuer}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Structural Analysis Projects & Community */}
        <section className="space-y-3">
          <h2 className="text-sm font-mono-tech font-semibold text-[#1e3a5f] border-b border-[#181715]/10 pb-1">
            STRUCTURAL PROJECTS, INTERNSHIPS & COMMUNITY LEADERSHIP
          </h2>
          <div className="space-y-2.5 text-xs text-[#2f2c27]">
            {content.academy.projectsAndInternships.map((p) => (
              <div key={p.id}>
                <p className="font-semibold">
                  {p.title} · {p.organization}{' '}
                  <span className="font-mono-tech font-normal text-[#5f5a51]">({p.period})</span>
                </p>
                <p className="text-[#4a4640]">
                  Tools: {p.tools.join(', ')} — {p.summary}
                </p>
              </div>
            ))}
            {content.community.map((c) => (
              <div key={c.id}>
                <p className="font-semibold">
                  {c.role} · {c.organization}{' '}
                  <span className="font-mono-tech font-normal text-[#5f5a51]">
                    ({c.location} · {c.period})
                  </span>
                </p>
                <p className="text-[#4a4640]">{c.highlights.join(' ')}</p>
              </div>
            ))}
          </div>
        </section>
      </article>
    </div>
  );
};
