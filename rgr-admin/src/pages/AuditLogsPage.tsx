import { useQuery } from '@tanstack/react-query'
import { FileText } from 'lucide-react'
import { api } from '../lib/api'
import { formatDateTime } from '../lib/format'
import { Card, EmptyState, Skeleton } from '../components/ui'

export default function AuditLogsPage() {
  const query = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: async () => (await api.get('/admin/audit-logs?limit=150')).data,
  })

  const logs = query.data?.logs || []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Administrative Audit Logs</h1>
        <p className="text-sm text-[#A1A1AA]">
          Immutable security & operations trail (Owner-only)
        </p>
      </div>

      <Card className="overflow-hidden">
        {query.isLoading ? (
          <div className="p-6"><Skeleton className="h-48 w-full" /></div>
        ) : logs.length === 0 ? (
          <EmptyState icon={<FileText className="w-6 h-6" />} title="No audit logs yet" description="Actions performed in the console are logged here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#18181B] uppercase text-[#A1A1AA] border-b border-white/[0.08]">
                <tr>
                  <th className="px-4 py-3 font-medium">Timestamp</th>
                  <th className="px-4 py-3 font-medium">Admin</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                  <th className="px-4 py-3 font-medium">Entity</th>
                  <th className="px-4 py-3 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {logs.map((log: any) => (
                  <tr key={log.id} className="hover:bg-[#18181B]/60">
                    <td className="px-4 py-3 text-[#A1A1AA] whitespace-nowrap">{formatDateTime(log.created_at)}</td>
                    <td className="px-4 py-3">{log.admin_email || 'System'}</td>
                    <td className="px-4 py-3 font-mono text-[#F5B82E]">{log.action}</td>
                    <td className="px-4 py-3 text-[#A1A1AA]">{log.entity_type} {log.entity_id ? `#${log.entity_id}` : ''}</td>
                    <td className="px-4 py-3 font-mono text-[#A1A1AA] max-w-md truncate">{log.details || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
