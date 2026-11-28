import React, { useState, useEffect } from 'react';
import { api } from '../../services/apiClient';
import { AccessLogEntry } from '@unified-vault/shared';
import {
  History,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  KeyRound,
  FileText,
  Clock,
  Ban,
  Building2,
} from 'lucide-react';

export const ActivityPage: React.FC = () => {
  const [logs, setLogs] = useState<AccessLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await api.getActivityLogs();
        setLogs(res.logs);
      } catch (err) {
        console.error('Failed to load logs', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  const getEventBadge = (type: string, outcome: string) => {
    switch (type) {
      case 'retrieval_allowed':
        return {
          icon: CheckCircle2,
          color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          label: 'Data Retrieved (Allowed)',
        };
      case 'retrieval_denied':
        return {
          icon: XCircle,
          color: 'bg-rose-50 text-rose-700 border-rose-200',
          label: 'Retrieval Blocked (Denied)',
        };
      case 'consent_granted':
        return {
          icon: KeyRound,
          color: 'bg-blue-50 text-blue-700 border-blue-200',
          label: 'Consent Granted',
        };
      case 'consent_revoked':
        return {
          icon: Ban,
          color: 'bg-rose-50 text-rose-700 border-rose-200',
          label: 'Consent Revoked',
        };
      case 'consent_denied':
        return {
          icon: XCircle,
          color: 'bg-amber-50 text-amber-700 border-amber-200',
          label: 'Consent Request Denied',
        };
      case 'consent_requested':
        return {
          icon: Clock,
          color: 'bg-purple-50 text-purple-700 border-purple-200',
          label: 'Request Received',
        };
      default:
        return {
          icon: History,
          color: 'bg-slate-50 text-slate-700 border-slate-200',
          label: type,
        };
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <History className="w-4 h-4" />
            <span>Cryptographic & Access Audit</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900">Activity & Access History</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Transparent, tamper-evident log of all third-party retrieval attempts, approvals, and security denials.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[250px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <History className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">No Activity Recorded Yet</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Events will be logged automatically when third-party applications request, retrieve, or are blocked from your data.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="divide-y divide-slate-100">
            {logs.map((log) => {
              const badge = getEventBadge(log.event_type, log.outcome);
              const Icon = badge.icon;

              return (
                <div key={log.id} className="p-4 hover:bg-slate-50/60 transition-colors flex items-start gap-3.5">
                  <div className={`p-2 rounded-xl border shrink-0 mt-0.5 ${badge.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${badge.color}`}>
                          {badge.label}
                        </span>
                        <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          <span>Recipient: {log.recipient_id}</span>
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(log.created_at).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                    </div>

                    {log.reason && (
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                        {log.reason}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-slate-400">
                      {log.resource_type && (
                        <span>Resource: <span className="font-semibold text-slate-600">{log.resource_type}</span></span>
                      )}
                      {log.consent_id && (
                        <span className="font-mono">Consent ID: {log.consent_id.slice(0, 8)}...</span>
                      )}
                      <span className="font-mono">Log ID: {log.id.slice(0, 8)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
