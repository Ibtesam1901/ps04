import React, { useState, useEffect } from 'react';
import { api } from '../../services/apiClient';
import { AccessLogEntry } from '@unified-vault/shared';
import {
  History,
  CheckCircle2,
  XCircle,
  KeyRound,
  Clock,
  Ban,
  Building2,
} from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState, LoadingState } from '../../components/ui/StateViews';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';

export const ActivityPage: React.FC = () => {
  const [logs, setLogs] = useState<AccessLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await api.getActivityLogs();
        setLogs(res.logs || []);
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to load activity logs');
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  const getEventBadge = (type: string) => {
    switch (type) {
      case 'retrieval_allowed':
        return { icon: CheckCircle2, tone: 'forest' as const, label: 'Data Retrieved' };
      case 'retrieval_denied':
        return { icon: XCircle, tone: 'rose' as const, label: 'Retrieval Blocked' };
      case 'consent_granted':
        return { icon: KeyRound, tone: 'sage' as const, label: 'Consent Granted' };
      case 'consent_revoked':
        return { icon: Ban, tone: 'rose' as const, label: 'Consent Revoked' };
      case 'consent_denied':
        return { icon: XCircle, tone: 'amber' as const, label: 'Request Denied' };
      case 'consent_requested':
        return { icon: Clock, tone: 'stone' as const, label: 'Request Received' };
      default:
        return { icon: History, tone: 'stone' as const, label: type };
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#252823] tracking-tight">
          Activity Logs
        </h1>
        <p className="text-xs sm:text-sm text-[#5A5E55] mt-1">
          Transparent, tamper-evident log of third-party retrieval attempts, approvals, and
          security denials.
        </p>
      </div>

      {errorMsg && (
        <FeedbackBanner type="error" message={errorMsg} onDismiss={() => setErrorMsg(null)} />
      )}

      {loading ? (
        <LoadingState label="Loading audit trail..." />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={<History className="w-5 h-5" />}
          title="No Activity Recorded Yet"
          description="Events will be logged automatically when third-party applications request, retrieve, or are blocked from your data."
        />
      ) : (
        <div className="bg-[#FFFDF7] border border-[#E2DDD0] rounded-2xl overflow-hidden shadow-card">
          <div className="divide-y divide-[#ECE7DA]">
            {logs.map((log) => {
              const badge = getEventBadge(log.event_type);
              const Icon = badge.icon;

              return (
                <div
                  key={log.id}
                  className="p-4 sm:p-5 hover:bg-[#FAF5E4]/60 transition-colors flex items-start gap-3.5"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#F3EEDB] border border-[#E2DDD0] text-[#1E3A2E] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 stroke-[1.8]" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                        <span className="text-xs font-semibold text-[#252823] inline-flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-[#868A80]" />
                          <span>{log.recipient_id}</span>
                        </span>
                      </div>

                      <span className="text-[11px] text-[#868A80]">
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
                      <p className="text-xs text-[#5A5E55] mt-2 leading-relaxed bg-[#FAF5E4]/80 px-3 py-2 rounded-xl border border-[#ECE7DA]">
                        {log.reason}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-[#868A80]">
                      {log.resource_type && (
                        <span>
                          Resource:{' '}
                          <span className="font-semibold text-[#5A5E55]">{log.resource_type}</span>
                        </span>
                      )}
                      {log.consent_id && (
                        <span className="font-mono">
                          Consent ID: {log.consent_id.slice(0, 8)}...
                        </span>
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
