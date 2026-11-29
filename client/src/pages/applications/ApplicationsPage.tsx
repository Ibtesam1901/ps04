import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { DemoApplication, ApplicationReadiness } from '@unified-vault/shared';
import {
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  GraduationCap,
  Briefcase,
  Building2,
} from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState, LoadingState } from '../../components/ui/StateViews';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';

export const ApplicationsPage: React.FC = () => {
  const [applications, setApplications] = useState<DemoApplication[]>([]);
  const [readinessMap, setReadinessMap] = useState<Record<string, ApplicationReadiness>>({});
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await api.listApplications();
        setApplications(res.applications || []);

        const readinessPromises = (res.applications || []).map(async (app) => {
          try {
            const rRes = await api.getApplicationReadiness(app.id);
            return { id: app.id, readiness: rRes.readiness };
          } catch {
            return null;
          }
        });

        const results = await Promise.all(readinessPromises);
        const map: Record<string, ApplicationReadiness> = {};
        results.forEach((r) => {
          if (r) map[r.id] = r.readiness;
        });
        setReadinessMap(map);
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to load application opportunities.');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) {
    return <LoadingState label="Loading application catalogue..." />;
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#252823] tracking-tight">
          Application Catalogue
        </h1>
        <p className="text-xs sm:text-sm text-[#5A5E55] mt-1">
          Apply to opportunities using your verified identity.
        </p>
      </div>

      {errorMsg && (
        <FeedbackBanner type="error" message={errorMsg} onDismiss={() => setErrorMsg(null)} />
      )}

      {applications.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-5 h-5" />}
          title="No Opportunities Available"
          description="Opportunities connected to your Identity Vault will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {applications.map((app, index) => {
            const readiness = readinessMap[app.id];
            const isReady = readiness?.is_ready;
            const score = readiness ? readiness.score : 0;
            const isScholarship =
              app.name.toLowerCase().includes('scholarship') || index % 2 === 0;
            const AppIcon = isScholarship ? GraduationCap : Briefcase;

            return (
              <div
                key={app.id}
                className="group relative bg-gradient-to-br from-[#FFFDF7] via-[#FAF5E4]/80 to-[#EFEAD8]/70 border border-[#E2DDD0] rounded-2xl p-6 sm:p-7 shadow-card hover:shadow-editorial hover:border-[#C7CBB8] transition-all flex flex-col justify-between overflow-hidden"
              >
                {/* Subtle editorial architectural silhouette on right */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 180 180"
                  className="pointer-events-none absolute -right-4 -bottom-4 w-40 h-40 opacity-[0.07] text-[#1E3A2E]"
                  fill="currentColor"
                >
                  {isScholarship ? (
                    <path d="M90 20L15 55v10h150V55L90 20zm-55 55v65h20V75H35zm45 0v65h20V75H80zm45 0v65h20V75h-20zM15 150v15h150v-15H15z" />
                  ) : (
                    <path d="M30 25h65v140H30V25zm75 35h45v105h-45V60zM45 45v15h15V45H45zm25 0v15h15V45H70zm-25 30v15h15V75H45zm25 0v15h15V75H70zm-25 30v15h15v-15H45zm25 0v15h15v-15H70z" />
                  )}
                </svg>

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-[#EAF0EC] text-[#1E3A2E] flex items-center justify-center">
                      <AppIcon className="w-5 h-5 stroke-[1.75]" />
                    </div>

                    <StatusBadge tone={isReady ? 'forest' : 'amber'}>
                      {isReady ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>100% Ready</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-3 h-3" />
                          <span>{score}% Ready</span>
                        </>
                      )}
                    </StatusBadge>
                  </div>

                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5A5E55] mb-1">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>{app.recipient_label}</span>
                  </div>

                  <h2 className="font-serif text-xl font-medium text-[#252823]">{app.name}</h2>
                  <p className="text-xs sm:text-[13px] text-[#5A5E55] mt-2 leading-relaxed max-w-md">
                    {app.description}
                  </p>

                  {/* Required Verification Chips */}
                  {app.requirements && app.requirements.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {app.requirements.map((req) => {
                        const isField = req.requirement_type === 'profile_field';
                        const isProvided = isField
                          ? readiness?.provided_profile_fields.includes(req.requirement_key)
                          : readiness?.provided_document_categories.includes(req.requirement_key);

                        return (
                          <span
                            key={req.id}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                              isProvided
                                ? 'bg-[#EAF0EC] border-[#C7CBB8] text-[#1E3A2E]'
                                : 'bg-[#FFFDF7] border-[#E2DDD0] text-[#868A80]'
                            }`}
                          >
                            {isProvided && <CheckCircle2 className="w-2.5 h-2.5" />}
                            <span>{req.requirement_key.replace(/_/g, ' ')}</span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="relative z-10 mt-6 pt-4 border-t border-[#E2DDD0]/80 flex items-center justify-between">
                  <Link
                    to={`/app/applications/${app.id}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1E3A2E] hover:bg-[#162C22] text-[#FFFDF7] text-xs font-medium shadow-sm transition-all"
                  >
                    <span>Apply Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <span className="text-[11px] text-[#5A5E55] font-medium">
                    Autofills from Vault
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
