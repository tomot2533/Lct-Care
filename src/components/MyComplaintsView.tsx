import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { FileText, LogIn, Plus, Search, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  updateComplaintByCitizen,
  withdrawComplaintByCitizen,
} from '../services/lntCareService';
import {
  COMPLAINT_CATEGORIES,
  FIELD_LIMITS,
  formatThaiDate,
  formatThaiDateTime,
  getCategoryLabel,
  getCategoryShortLabel,
  LOENG_NOK_THA_SUBDISTRICTS,
  STATUS_META,
  URGENCY_META,
  type AppView,
  type Complaint,
  type ComplaintCategory,
  type ComplaintStatus,
  type ComplaintUrgency,
} from '../types/lntCare';
import { CaseThread } from './CaseThread';

interface MyComplaintsViewProps {
  onNavigate: (view: AppView) => void;
}

type FilterStatus = 'all' | ComplaintStatus;

export function MyComplaintsView({ onNavigate }: MyComplaintsViewProps) {
  const { user, authReady, signingIn, authError, signInWithGoogle } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Inline edit state for pending complaints
  const [editing, setEditing] = useState(false);
  const [editSubject, setEditSubject] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editVillage, setEditVillage] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSubdistrict, setEditSubdistrict] = useState('');
  const [editCategory, setEditCategory] = useState<ComplaintCategory>('infrastructure');
  const [editUrgency, setEditUrgency] = useState<ComplaintUrgency>('normal');
  const [savingEdit, setSavingEdit] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) {
      setComplaints([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const path = 'complaints';
    // Scoped single-field query (no composite index required); sorted client-side by createdAt desc
    const q = query(collection(db, path), where('reporterUid', '==', uid), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items: Complaint[] = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Complaint, 'id'>),
          }))
          .sort((a, b) => {
            const ta = a.createdAt?.toMillis() ?? Date.now();
            const tb = b.createdAt?.toMillis() ?? Date.now();
            return tb - ta;
          });
        setComplaints(items);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [authReady, uid]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.trackingCode.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.subdistrict.toLowerCase().includes(q)
      );
    });
  }, [complaints, statusFilter, searchTerm]);

  const selectedComplaint = useMemo(
    () => complaints.find((c) => c.id === selectedId) ?? filtered[0] ?? null,
    [complaints, filtered, selectedId],
  );

  useEffect(() => {
    setEditing(false);
    setConfirmWithdraw(false);
    setActionError(null);
  }, [selectedComplaint?.id]);

  const startEditing = (c: Complaint) => {
    setEditSubject(c.subject);
    setEditDescription(c.description);
    setEditLocation(c.locationDetail);
    setEditVillage(c.villageNo);
    setEditPhone(c.reporterPhone);
    setEditSubdistrict(c.subdistrict);
    setEditCategory(c.category);
    setEditUrgency(c.urgency);
    setActionError(null);
    setEditing(true);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    setSavingEdit(true);
    setActionError(null);
    try {
      await updateComplaintByCitizen(selectedComplaint.id, {
        reporterName: selectedComplaint.reporterName,
        reporterPhone: editPhone.trim(),
        category: editCategory,
        urgency: editUrgency,
        subdistrict: editSubdistrict,
        villageNo: editVillage.trim(),
        locationDetail: editLocation.trim(),
        subject: editSubject.trim(),
        description: editDescription.trim(),
      });
      setEditing(false);
    } catch (err) {
      console.error(err);
      setActionError('ไม่สามารถบันทึกการแก้ไขได้ กรุณาตรวจสอบความครบถ้วนของข้อมูล');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleWithdraw = async () => {
    if (!selectedComplaint) return;
    setSavingEdit(true);
    setActionError(null);
    try {
      await withdrawComplaintByCitizen(selectedComplaint.id);
      setConfirmWithdraw(false);
    } catch (err) {
      console.error(err);
      setActionError('ไม่สามารถยกเลิกเรื่องได้ในขณะนี้');
    } finally {
      setSavingEdit(false);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-48 bg-white border border-[#E5E2DA] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E5E2DA] rounded-xl p-8 sm:p-10">
          <p className="text-sm text-[#9A6B2F] font-medium mb-2">พื้นที่ติดตามเรื่องร้องเรียนส่วนตัว</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mb-3">
            เข้าสู่ระบบเพื่อดูสถานะเรื่องร้องเรียนของท่าน
          </h1>
          <p className="text-sm text-[#57534E] leading-relaxed mb-6">
            ระบบ LNT Care แสดงข้อมูลเฉพาะเรื่องที่แจ้งภายใต้บัญชีของท่านเพื่อความปลอดภัยและคุ้มครองข้อมูลส่วนบุคคล
          </p>
          {authError && (
            <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3 mb-5">
              {authError}
            </p>
          )}
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            disabled={signingIn}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            {signingIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วยบัญชี Google'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-sm text-[#9A6B2F] font-medium mb-1">ติดตามความคืบหน้า</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
            เรื่องร้องเรียนของฉัน
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('submit')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          แจ้งเรื่องใหม่
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg overflow-x-auto">
          {(
            [
              { id: 'all', label: `ทั้งหมด (${complaints.length})` },
              { id: 'pending', label: 'รอรับเรื่อง' },
              { id: 'in_progress', label: 'กำลังดำเนินการ' },
              { id: 'awaiting_info', label: 'ขอข้อมูลเพิ่ม' },
              { id: 'resolved', label: 'เสร็จสิ้น' },
            ] as { id: FilterStatus; label: string }[]
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  active
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ค้นหารหัสติดตาม หรือหัวข้อเรื่อง..."
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-[#D6D3CB] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1B365D]"
          />
        </div>
      </div>

      {/* Content Grid */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-24 bg-white border border-[#E5E2DA] rounded-xl animate-pulse" />
            ))}
          </div>
          <div className="lg:col-span-7 h-96 bg-white border border-[#E5E2DA] rounded-xl animate-pulse" />
        </div>
      ) : complaints.length === 0 ? (
        <div className="bg-white border border-[#E5E2DA] rounded-xl p-12 text-center">
          <FileText className="w-10 h-10 text-[#A8A29E] mx-auto mb-4" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[#1C1917] mb-1.5">
            ท่านยังไม่มีรายการแจ้งเรื่องร้องเรียน
          </h2>
          <p className="text-sm text-[#57534E] max-w-md mx-auto mb-6">
            หากพบปัญหาความเดือดร้อนในพื้นที่อำเภอเลิงนกทา หรือต้องการขอคำปรึกษาจากเจ้าหน้าที่
            สามารถส่งเรื่องผ่านแบบฟอร์มได้ทันที
          </p>
          <button
            type="button"
            onClick={() => onNavigate('submit')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            แจ้งเรื่องร้องเรียนเรื่องแรก
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Master List */}
          <div className="lg:col-span-5 bg-white border border-[#E5E2DA] rounded-xl divide-y divide-[#E5E2DA] overflow-hidden">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#57534E]">
                ไม่พบเรื่องร้องเรียนที่ตรงกับตัวกรอง
              </div>
            ) : (
              filtered.map((item) => {
                const isSelected = selectedComplaint?.id === item.id;
                const statusInfo = STATUS_META[item.status];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left p-5 transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#F3F6FA]' : 'bg-white hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                      <span className="font-mono-tabular font-medium text-[#1B365D]">
                        {item.trackingCode}
                      </span>
                      <span className={`font-medium ${statusInfo.textClass}`}>
                        {statusInfo.label}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#1C1917] line-clamp-1 mb-1">
                      {item.subject}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#78716C]">
                      <span>{getCategoryShortLabel(item.category)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.subdistrict}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatThaiDate(item.createdAt)}</span>
                      {item.messageCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#1B365D] font-medium tabular-nums">
                            {item.messageCount} ข้อความ
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Detail & Live Conversation Panel */}
          <div className="lg:col-span-7">
            {selectedComplaint ? (
              <div className="bg-white border border-[#E5E2DA] rounded-xl divide-y divide-[#E5E2DA]">
                <div className="p-6 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716C] mb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular font-semibold text-[#1B365D]">
                        {selectedComplaint.trackingCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${STATUS_META[selectedComplaint.status].textClass}`}>
                        {STATUS_META[selectedComplaint.status].label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={URGENCY_META[selectedComplaint.urgency].textClass}>
                        ความเร่งด่วน: {URGENCY_META[selectedComplaint.urgency].label}
                      </span>
                    </div>
                    <span className="tabular-nums">
                      แจ้งเมื่อ {formatThaiDateTime(selectedComplaint.createdAt)}
                    </span>
                  </div>

                  <h2 className="font-display text-xl font-semibold text-[#1C1917] mb-2">
                    {selectedComplaint.subject}
                  </h2>
                  <p className="text-xs text-[#57534E] mb-4">
                    {STATUS_META[selectedComplaint.status].description}
                  </p>

                  {editing ? (
                    <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-4 pt-3 border-t border-[#E5E2DA]">
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-sm font-semibold text-[#1C1917]">
                          แก้ไขรายละเอียดเรื่องร้องเรียน
                        </h3>
                        <button
                          type="button"
                          onClick={() => setEditing(false)}
                          className="text-[#78716C] hover:text-[#1C1917] cursor-pointer"
                          aria-label="ยกเลิกการแก้ไข"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <select
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value as ComplaintCategory)}
                          className="px-3 py-2 text-sm border border-[#D6D3CB] rounded-lg"
                        >
                          {COMPLAINT_CATEGORIES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={editSubdistrict}
                          onChange={(e) => setEditSubdistrict(e.target.value)}
                          className="px-3 py-2 text-sm border border-[#D6D3CB] rounded-lg"
                        >
                          {LOENG_NOK_THA_SUBDISTRICTS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={editVillage}
                          maxLength={FIELD_LIMITS.VILLAGE_MAX}
                          onChange={(e) => setEditVillage(e.target.value)}
                          placeholder="หมู่ที่ / หมู่บ้าน"
                          className="px-3 py-2 text-sm border border-[#D6D3CB] rounded-lg"
                        />
                        <input
                          type="tel"
                          required
                          value={editPhone}
                          maxLength={FIELD_LIMITS.PHONE_MAX}
                          onChange={(e) => setEditPhone(e.target.value)}
                          placeholder="เบอร์โทรศัพท์"
                          className="px-3 py-2 text-sm font-mono-tabular border border-[#D6D3CB] rounded-lg"
                        />
                      </div>
                      <input
                        type="text"
                        required
                        value={editLocation}
                        maxLength={FIELD_LIMITS.LOCATION_MAX}
                        onChange={(e) => setEditLocation(e.target.value)}
                        placeholder="จุดสังเกต / สถานที่"
                        className="w-full px-3 py-2 text-sm border border-[#D6D3CB] rounded-lg"
                      />
                      <input
                        type="text"
                        required
                        value={editSubject}
                        maxLength={FIELD_LIMITS.SUBJECT_MAX}
                        onChange={(e) => setEditSubject(e.target.value)}
                        placeholder="หัวข้อเรื่อง"
                        className="w-full px-3 py-2 text-sm border border-[#D6D3CB] rounded-lg"
                      />
                      <textarea
                        rows={4}
                        required
                        value={editDescription}
                        maxLength={FIELD_LIMITS.DESCRIPTION_MAX}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#D6D3CB] rounded-lg"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditing(false)}
                          className="px-4 py-2 text-sm text-[#57534E] border border-[#D6D3CB] rounded-lg cursor-pointer"
                        >
                          ยกเลิก
                        </button>
                        <button
                          type="submit"
                          disabled={savingEdit}
                          className="px-4 py-2 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] disabled:opacity-60 cursor-pointer"
                        >
                          {savingEdit ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 py-4 border-y border-[#E5E2DA] text-sm">
                        <div>
                          <dt className="text-xs text-[#78716C]">หมวดหมู่</dt>
                          <dd className="text-[#1C1917] font-medium mt-0.5">
                            {getCategoryLabel(selectedComplaint.category)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#78716C]">พื้นที่</dt>
                          <dd className="text-[#1C1917] mt-0.5">
                            {selectedComplaint.subdistrict}
                            {selectedComplaint.villageNo ? ` · ${selectedComplaint.villageNo}` : ''}
                          </dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-xs text-[#78716C]">สถานที่ / จุดสังเกต</dt>
                          <dd className="text-[#1C1917] mt-0.5">
                            {selectedComplaint.locationDetail}
                          </dd>
                        </div>
                        {selectedComplaint.assignedOfficer && (
                          <div className="sm:col-span-2">
                            <dt className="text-xs text-[#78716C]">เจ้าหน้าที่ผู้รับผิดชอบ</dt>
                            <dd className="text-[#1B365D] font-medium mt-0.5">
                              {selectedComplaint.assignedOfficer}
                            </dd>
                          </div>
                        )}
                      </dl>

                      <div className="mt-4">
                        <p className="text-xs text-[#78716C] mb-1">รายละเอียดเรื่องที่แจ้ง</p>
                        <p className="text-sm text-[#1C1917] whitespace-pre-wrap leading-relaxed">
                          {selectedComplaint.description}
                        </p>
                      </div>

                      {selectedComplaint.resolutionSummary && (
                        <div className="mt-5 p-4 bg-[#FAF9F6] border border-[#E5E2DA] rounded-lg">
                          <p className="text-xs font-semibold text-[#15803D] mb-1">
                            สรุปผลการดำเนินการจากที่ทำการปกครองอำเภอเลิงนกทา
                          </p>
                          <p className="text-sm text-[#1C1917] whitespace-pre-wrap leading-relaxed">
                            {selectedComplaint.resolutionSummary}
                          </p>
                        </div>
                      )}

                      {actionError && (
                        <p role="alert" className="mt-3 text-xs text-[#B91C1C]">
                          {actionError}
                        </p>
                      )}

                      {selectedComplaint.status === 'pending' && (
                        <div className="mt-5 pt-4 border-t border-[#F0EDE6] flex flex-wrap items-center justify-between gap-3">
                          <span className="text-xs text-[#78716C]">
                            สามารถแก้ไขหรือยกเลิกได้ก่อนเจ้าหน้าที่รับเรื่อง
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEditing(selectedComplaint)}
                              className="px-3.5 py-1.5 text-xs font-medium text-[#1C1917] bg-white border border-[#D6D3CB] rounded-md hover:bg-[#F3F1EC] cursor-pointer"
                            >
                              แก้ไขรายละเอียด
                            </button>
                            {confirmWithdraw ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={savingEdit}
                                  onClick={() => void handleWithdraw()}
                                  className="px-3 py-1.5 text-xs font-medium text-white bg-[#B91C1C] rounded-md hover:bg-[#991B1B] cursor-pointer"
                                >
                                  ยืนยันยกเลิกเรื่อง
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmWithdraw(false)}
                                  className="px-2.5 py-1.5 text-xs text-[#57534E] cursor-pointer"
                                >
                                  ไม่ยกเลิก
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmWithdraw(true)}
                                className="px-3.5 py-1.5 text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                              >
                                ยกเลิกเรื่องนี้
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Live Q&A Conversation with District Officers */}
                <div className="p-6 sm:p-7">
                  <CaseThread complaint={selectedComplaint} viewerRole="citizen" />
                </div>
              </div>
            ) : (
              <div className="bg-white border border-[#E5E2DA] rounded-xl p-10 text-center text-sm text-[#57534E]">
                เลือกรายการทางด้านซ้ายเพื่อดูรายละเอียดและสนทนากับเจ้าหน้าที่
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
