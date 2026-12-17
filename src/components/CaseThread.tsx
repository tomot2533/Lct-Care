import { useEffect, useRef, useState, type FormEvent } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { MessageSquare, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { sendComplaintMessage } from '../services/lntCareService';
import {
  ADMIN_QUICK_REPLIES,
  FIELD_LIMITS,
  formatThaiDateTime,
  STATUS_META,
  type Complaint,
  type ComplaintMessage,
  type ComplaintStatus,
  type SenderRole,
} from '../types/lntCare';

interface CaseThreadProps {
  complaint: Complaint;
  viewerRole: SenderRole;
}

export function CaseThread({ complaint, viewerRole }: CaseThreadProps) {
  const { user, profile, authReady } = useAuth();
  const [messages, setMessages] = useState<ComplaintMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [nextStatus, setNextStatus] = useState<ComplaintStatus | ''>('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const complaintId = complaint.id;
  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid || !complaintId) return;
    setLoading(true);
    const path = `complaints/${complaintId}/messages`;
    const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: ComplaintMessage[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ComplaintMessage, 'id'>),
        }));
        setMessages(list);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [authReady, uid, complaintId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  const isTerminalForCitizen =
    viewerRole === 'citizen' &&
    (complaint.status === 'resolved' || complaint.status === 'closed');

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || sending || isTerminalForCitizen) return;
    const trimmed = draft.trim();
    if (!trimmed) return;

    setSending(true);
    setSendError(null);
    try {
      const senderLabel =
        viewerRole === 'admin'
          ? profile?.displayName
            ? `${profile.displayName} (เจ้าหน้าที่อำเภอ)`
            : 'เจ้าหน้าที่ศูนย์ดำรงธรรมอำเภอเลิงนกทา'
          : profile?.displayName || complaint.reporterName || user.displayName || 'ผู้แจ้งเรื่อง';

      await sendComplaintMessage(
        complaint,
        user,
        senderLabel,
        viewerRole,
        trimmed,
        viewerRole === 'admin' && nextStatus ? nextStatus : undefined,
      );
      setDraft('');
      setNextStatus('');
    } catch (err) {
      console.error(err);
      setSendError('ไม่สามารถส่งข้อความได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-semibold text-[#1C1917] flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#1B365D]" aria-hidden="true" />
          ช่องทางตอบคำถามและประสานงาน ({messages.length})
        </h3>
        <span className="text-xs text-[#78716C]">อัปเดตอัตโนมัติแบบเรียลไทม์</span>
      </div>

      {/* Messages List */}
      <div className="bg-[#FAF9F6] border border-[#E5E2DA] rounded-lg p-4 max-h-80 overflow-y-auto space-y-3">
        {loading ? (
          <div className="space-y-2.5 animate-pulse">
            <div className="h-12 w-3/4 bg-[#EFECE5] rounded-lg" />
            <div className="h-12 w-2/3 ml-auto bg-[#EFECE5] rounded-lg" />
          </div>
        ) : messages.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-[#57534E]">ยังไม่มีข้อความสนทนาในกรณีนี้</p>
            <p className="text-xs text-[#78716C] mt-1">
              {viewerRole === 'admin'
                ? 'เจ้าหน้าที่สามารถส่งคำตอบ คำแนะนำ หรือขอข้อมูลเพิ่มเติมจากผู้แจ้งได้ด้านล่าง'
                : 'ท่านสามารถส่งคำถามหรือรายละเอียดเพิ่มเติมให้เจ้าหน้าที่ได้ด้านล่าง'}
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOfficer = msg.senderRole === 'admin';
            return (
              <div
                key={msg.id}
                className={`p-3.5 rounded-lg border ${
                  isOfficer
                    ? 'bg-white border-[#C7D2E5]'
                    : 'bg-[#F3F1EC] border-[#E5E2DA]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-semibold ${
                        isOfficer ? 'text-[#1B365D]' : 'text-[#1C1917]'
                      }`}
                    >
                      {msg.senderName}
                    </span>
                    <span aria-hidden="true" className="text-[#A8A29E]">
                      ·
                    </span>
                    <span className={isOfficer ? 'text-[#1B365D]' : 'text-[#78716C]'}>
                      {isOfficer ? 'เจ้าหน้าที่อำเภอเลิงนกทา' : 'ผู้แจ้งเรื่อง'}
                    </span>
                  </div>
                  <span className="text-[#78716C] tabular-nums">
                    {formatThaiDateTime(msg.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-[#1C1917] whitespace-pre-wrap leading-relaxed">
                  {msg.body}
                </p>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Reply Templates for Admin */}
      {viewerRole === 'admin' && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#57534E]">ข้อความตอบกลับมาตรฐานสำหรับเจ้าหน้าที่</p>
          <div className="flex flex-wrap gap-1.5">
            {ADMIN_QUICK_REPLIES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => {
                  setDraft(tpl.body);
                  if (tpl.suggestedStatus) setNextStatus(tpl.suggestedStatus);
                }}
                className="px-3 py-1.5 text-xs font-medium text-[#1B365D] bg-[#F3F6FA] border border-[#D3DFEE] rounded-md hover:bg-[#E7EEF7] transition-colors cursor-pointer whitespace-nowrap"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Composer */}
      {isTerminalForCitizen ? (
        <p className="text-xs text-[#57534E] bg-[#F3F1EC] border border-[#E5E2DA] rounded-lg px-4 py-3">
          กรณีนี้มีสถานะ “{STATUS_META[complaint.status].label}” แล้ว จึงปิดการส่งข้อความเพิ่มเติม
          หากต้องการแจ้งปัญหาใหม่กรุณาสร้างเรื่องร้องเรียนใหม่
        </p>
      ) : (
        <form onSubmit={(e) => void handleSend(e)} className="space-y-3">
          <div>
            <textarea
              rows={3}
              maxLength={FIELD_LIMITS.MESSAGE_MAX}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={
                viewerRole === 'admin'
                  ? 'พิมพ์คำตอบ คำแนะนำ หรือคำถามถึงผู้แจ้งเรื่อง...'
                  : 'พิมพ์ข้อมูลเพิ่มเติมหรือคำถามถึงเจ้าหน้าที่...'
              }
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6D3CB] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1B365D] focus:ring-2 focus:ring-[#1B365D]/15"
            />
          </div>

          {sendError && (
            <p role="alert" className="text-xs text-[#B91C1C]">
              {sendError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            {viewerRole === 'admin' ? (
              <div className="flex items-center gap-2">
                <label htmlFor={`reply-status-${complaint.id}`} className="text-xs text-[#57534E]">
                  เปลี่ยนสถานะพร้อมส่ง:
                </label>
                <select
                  id={`reply-status-${complaint.id}`}
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as ComplaintStatus | '')}
                  className="px-2.5 py-1.5 text-xs bg-white border border-[#D6D3CB] rounded-md text-[#1C1917]"
                >
                  <option value="">คงสถานะเดิม ({STATUS_META[complaint.status].label})</option>
                  <option value="in_progress">กำลังดำเนินการ</option>
                  <option value="awaiting_info">ขอข้อมูลเพิ่มเติม</option>
                  <option value="resolved">ดำเนินการเสร็จสิ้น</option>
                  <option value="closed">ปิดเรื่อง</option>
                </select>
              </div>
            ) : (
              <span className="text-xs text-[#78716C] tabular-nums">
                {draft.length}/{FIELD_LIMITS.MESSAGE_MAX}
              </span>
            )}

            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              {sending ? 'กำลังส่ง...' : viewerRole === 'admin' ? 'ส่งคำตอบถึงประชาชน' : 'ส่งข้อความ'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
