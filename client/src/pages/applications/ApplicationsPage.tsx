import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { DemoApplication, ApplicationReadiness } from '@unified-vault/shared';
import {
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  Building2,
  FileCheck2,
} from 'lucide-react';

export const ApplicationsPage: React.FC = () => {
  const [applications, setApplications] = useState<DemoApplication[]>([]);
  const [readinessMap, setReadinessMap] = useState<Record<string, ApplicationReadiness>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await api.listApplications();
        setApplications(res.applications);

        const readinessPromises = res.applications.map(async (app) => {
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
      } catch (err) {
        console.error('Failed to load applications', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <FileSpreadsheet className="w-4 h-4" />
            <span>Opportunity Catalogue</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900">Demo Applications & Readiness</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Test how your sovereign profile and uploaded documents enable zero-friction autofill for grants and jobs.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {applications.map((app) => {
          const readiness = readinessMap[app.id];
          const isReady = readiness?.is_ready;
          const score = readiness ? readiness.score : 0;

          return (
            <div
              key={app.id}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:border-emerald-300 transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 text-slate-700 font-medium text-[11px] rounded-lg">
                    <Building2 className="w-3.5 h-3.5 text-slate-500" />
                    <span>{app.recipient_label}</span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      isReady
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {isReady ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>100% Ready</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3 h-3 text-amber-600" />
                        <span>{score}% Ready</span>
                      </>
                    )}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 mt-1">{app.name}</h3>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">{app.description}</p>

                {/* Purpose box */}
                <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] text-slate-600">
                  <span className="font-semibold text-slate-800">Stated Purpose:</span> {app.purpose}
                </div>

                {/* Requirements summary */}
                <div className="mt-4 space-y-2">
                  <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                    Required Verification Items:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {app.requirements?.map((req) => {
                      const isField = req.requirement_type === 'profile_field';
                      const isProvided = isField
                        ? readiness?.provided_profile_fields.includes(req.requirement_key)
                        : readiness?.provided_document_categories.includes(req.requirement_key);

                      return (
                        <span
                          key={req.id}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium border ${
                            isProvided
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-slate-100 border-slate-200 text-slate-500'
                          }`}
                        >
                          {isProvided && <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />}
                          <span>{req.requirement_key.replace('_', ' ')}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-medium">Autofills from Vault</span>
                <Link
                  to={`/app/applications/${app.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl shadow-sm transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Apply with Autofill</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
