import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  Check,
  Download,
  Phone,
  Save,
  Search,
  ShieldAlert,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  addAdminOfficer,
  listAdminOfficers,
  removeAdminOfficer,
  updateComplaintByAdmin,
} from '../services/lntCareService';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  COMPLAINT_CATEGORIES,
  FIELD_LIMITS,
  formatThaiDate,
  formatThaiDateTime,
  getCategoryLabel,
  getCategoryShortLabel,
  LOENG_NOK_THA_SUBDISTRICTS,
  STATUS_META,
  URGENCY_META,
  type AdminOfficer,
  type AppView,
  type Complaint,
  type ComplaintCategory,
  type ComplaintStatus,
  type ComplaintUrgency,
} from '../types/lntCare';
import { CaseThread } from './CaseThread';

interface AdminDashboardViewProps {
  onNavigate: (view: AppView) => void;
}

type AdminTab = 'cases' | 'officers';

export function AdminDashboardView({ onNavigate }: AdminDashboardViewProps) {
  const { user, isAdmin, authReady } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('cases');

  // Cases live stream
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loadingCases, setLoadingCases] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>('all');
  const [subdistrictFilter, setSubdistrictFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ComplaintCategory>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Selected case admin form state
  const [editStatus, setEditStatus] = useState<ComplaintStatus>('pending');
  const [editUrgency, setEditUrgency] = useState<ComplaintUrgency>('normal');
  const [editOfficer, setEditOfficer] = useState('');
  const [editResolution, setEditResolution] = useState('');
  const [savingCase, setSavingCase] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Officers management
  const [officers, setOfficers] = useState<AdminOfficer[]>([]);
  const [loadingOfficers, setLoadingOfficers] = useState(false);
  const [newOfficerUid, setNewOfficerUid] = useState('');
  const [newOfficerEmail, setNewOfficerEmail] = useState('');
  const [newOfficerName, setNewOfficerName] = useState('');
  const [newOfficerDept, setNewOfficerDept] = useState('ศูนย์ดำรงธรรมอำเภอเลิงนกทา');
  const [officerError, setOfficerError] = useState<string | null>(null);
  const [savingOfficer, setSavingOfficer] = useState(false);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid || !isAdmin) {
      setComplaints([]);
      setLoadingCases(false);
      return;
    }
    setLoadingCases(true);
    const path = 'complaints';
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: Complaint[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Complaint, 'id'>),
        }));
        setComplaints(list);
        setLoadingCases(false);
      },
      (error) => {
        setLoadingCases(false);
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [authReady, uid, isAdmin]);

  const fetchOfficers = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingOfficers(true);
    try {
      const list = await listAdminOfficers();
      setOfficers(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingOfficers(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (activeTab === 'officers' && isAdmin) {
      void fetchOfficers();
    }
  }, [activeTab, isAdmin, fetchOfficers]);

  const stats = useMemo(() => {
    const counts = {
      total: complaints.length,
      pending: 0,
      in_progress: 0,
      awaiting_info: 0,
      resolved: 0,
      emergency: 0,
    };
    for (const c of complaints) {
      if (c.status === 'pending') counts.pending += 1;
      else if (c.status === 'in_progress') counts.in_progress += 1;
      else if (c.status === 'awaiting_info') counts.awaiting_info += 1;
      else if (c.status === 'resolved' || c.status === 'closed') counts.resolved += 1;
      if (c.urgency === 'emergency' && c.status !== 'resolved' && c.status !== 'closed') {
        counts.emergency += 1;
      }
    }
    return counts;
  }, [complaints]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (subdistrictFilter !== 'all' && c.subdistrict !== subdistrictFilter) return false;
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        c.trackingCode.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.reporterName.toLowerCase().includes(q) ||
        c.reporterPhone.toLowerCase().includes(q) ||
        c.subdistrict.toLowerCase().includes(q)
      );
    });
  }, [complaints, statusFilter, subdistrictFilter, categoryFilter, searchTerm]);

  const selectedComplaint = useMemo(
    () => complaints.find((c) => c.id === selectedId) ?? filtered[0] ?? null,
    [complaints, filtered, selectedId],
  );

  useEffect(() => {
    if (selectedComplaint) {
      setEditStatus(selectedComplaint.status);
      setEditUrgency(selectedComplaint.urgency);
      setEditOfficer(selectedComplaint.assignedOfficer || '');
      setEditResolution(selectedComplaint.resolutionSummary || '');
      setSaveFeedback(null);
    }
  }, [
    selectedComplaint?.id,
    selectedComplaint?.status,
    selectedComplaint?.urgency,
    selectedComplaint?.assignedOfficer,
    selectedComplaint?.resolutionSummary,
  ]);

  const handleSaveCaseUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    setSavingCase(true);
    setSaveFeedback(null);
    try {
      await updateComplaintByAdmin(selectedComplaint.id, {
        status: editStatus,
        urgency: editUrgency,
        assignedOfficer: editOfficer.trim(),
        resolutionSummary: editResolution.trim(),
      });
      setSaveFeedback('บันทึกการอัปเดตสถานะเรียบร้อยแล้ว');
    } catch (err) {
      console.error(err);
      setSaveFeedback('เกิดข้อผิดพลาดในการบันทึก กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSavingCase(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'รหัสติดตาม',
      'วันที่แจ้ง',
      'สถานะ',
      'ความเร่งด่วน',
      'หมวดหมู่',
      'ตำบล',
      'หมู่บ้าน',
      'หัวข้อเรื่อง',
      'ผู้แจ้ง',
      'เบอร์โทร',
      'เจ้าหน้าที่รับผิดชอบ',
    ];
    const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = filtered.map((c) => [
      c.trackingCode,
      formatThaiDateTime(c.createdAt),
      STATUS_META[c.status].label,
      URGENCY_META[c.urgency].label,
      getCategoryShortLabel(c.category),
      c.subdistrict,
      c.villageNo,
      c.subject,
      c.reporterName,
      c.reporterPhone,
      c.assignedOfficer || '-',
    ]);
    const csvContent =
      '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lnt-care-cases-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAddOfficer = async (e: FormEvent) => {
    e.preventDefault();
    setOfficerError(null);
    const cleanUid = newOfficerUid.trim();
    if (!FIELD_LIMITS.ID_PATTERN.test(cleanUid)) {
      setOfficerError('รหัส UID ต้องประกอบด้วยตัวอักษรภาษาอังกฤษ ตัวเลข ขีดกลาง หรือขีดล่างเท่านั้น');
      return;
    }
    setSavingOfficer(true);
    try {
      await addAdminOfficer({
        uid: cleanUid,
        email: newOfficerEmail.trim(),
        officerName: newOfficerName.trim(),
        department: newOfficerDept.trim(),
      });
      setNewOfficerUid('');
      setNewOfficerEmail('');
      setNewOfficerName('');
      await fetchOfficers();
    } catch (err) {
      console.error(err);
      setOfficerError('ไม่สามารถเพิ่มสิทธิ์เจ้าหน้าที่ได้ กรุณาตรวจสอบข้อมูลอีกครั้ง');
    } finally {
      setSavingOfficer(false);
    }
  };

  const handleRemoveOfficer = async (targetUid: string) => {
    try {
      await removeAdminOfficer(targetUid);
      await fetchOfficers();
    } catch (err) {
      console.error(err);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-48 bg-white border border-[#E5E2DA] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E5E2DA] rounded-xl p-8 sm:p-10 text-center">
          <ShieldAlert className="w-10 h-10 text-[#B45309] mx-auto mb-4" aria-hidden="true" />
          <h1 className="font-display text-2xl font-semibold text-[#1C1917] mb-2">
            จำกัดสิทธิ์เฉพาะเจ้าหน้าที่ที่ทำการปกครองอำเภอเลิงนกทา
          </h1>
          <p className="text-sm text-[#57534E] leading-relaxed mb-6">
            บัญชีปัจจุบันของท่านไม่มีสิทธิ์เข้าถึงระบบจัดการเรื่องร้องเรียนสำหรับเจ้าหน้าที่ (Admin)
            หากท่านเป็นประชาชนสามารถแจ้งเรื่องและติดตามสถานะได้ที่หน้าหลัก
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] cursor-pointer"
          >
            กลับสู่หน้าหลัก
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20">
      {/* Workspace Header & Tab Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E5E2DA] mb-6">
        <div>
          <p className="text-xs text-[#78716C] mb-1">
            ระบบเจ้าหน้าที่ · ศูนย์ดำรงธรรมอำเภอเลิงนกทา ({user.email})
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
            ศูนย์จัดการเรื่องร้องเรียนและช่วยเหลือประชาชน
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('cases')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'cases'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              รายการเรื่องร้องเรียน
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('officers')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'officers'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              จัดการสิทธิ์เจ้าหน้าที่
            </button>
          </div>

          {activeTab === 'cases' && (
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#1C1917] bg-white border border-[#D6D3CB] rounded-lg hover:bg-[#F3F1EC] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              ส่งออก CSV
            </button>
          )}
        </div>
      </div>

      {activeTab === 'cases' ? (
        <>
          {/* Flat KPI Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 bg-white border border-[#E5E2DA] rounded-xl mb-6 overflow-hidden">
            <div className="p-4 sm:p-5 border-b sm:border-b-0 border-r border-[#E5E2DA]">
              <p className="text-xs text-[#78716C]">เรื่องทั้งหมด</p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#1C1917] mt-1">
                {stats.total}
              </p>
            </div>
            <div className="p-4 sm:p-5 border-b sm:border-b-0 sm:border-r border-[#E5E2DA]">
              <p className="text-xs text-[#78716C]">รอรับเรื่อง</p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#B45309] mt-1">
                {stats.pending}
              </p>
            </div>
            <div className="p-4 sm:p-5 border-b sm:border-b-0 border-r border-[#E5E2DA]">
              <p className="text-xs text-[#78716C]">กำลังดำเนินการ</p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#1D4ED8] mt-1">
                {stats.in_progress}
              </p>
            </div>
            <div className="p-4 sm:p-5 border-b sm:border-b-0 sm:border-r border-[#E5E2DA]">
              <p className="text-xs text-[#78716C]">ขอข้อมูลเพิ่ม</p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#C2410C] mt-1">
                {stats.awaiting_info}
              </p>
            </div>
            <div className="p-4 sm:p-5 col-span-2 sm:col-span-1">
              <p className="text-xs text-[#78716C]">เสร็จสิ้น / ปิดเรื่อง</p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#15803D] mt-1">
                {stats.resolved}
              </p>
            </div>
          </div>

          {/* Filter & Search Controls */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-6">
            <div className="md:col-span-4 relative">
              <Search
                className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ค้นหารหัสติดตาม ชื่อผู้แจ้ง เบอร์โทร หรือหัวข้อ..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#D6D3CB] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="กรองตามสถานะ"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | ComplaintStatus)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6D3CB] rounded-lg text-[#1C1917]"
              >
                <option value="all">สถานะทั้งหมด</option>
                <option value="pending">รอรับเรื่อง</option>
                <option value="in_progress">กำลังดำเนินการ</option>
                <option value="awaiting_info">ขอข้อมูลเพิ่มเติม</option>
                <option value="resolved">ดำเนินการเสร็จสิ้น</option>
                <option value="closed">ปิดเรื่อง</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="กรองตามตำบล"
                value={subdistrictFilter}
                onChange={(e) => setSubdistrictFilter(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6D3CB] rounded-lg text-[#1C1917]"
              >
                <option value="all">ทุกตำบล (10)</option>
                {LOENG_NOK_THA_SUBDISTRICTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="กรองตามหมวดหมู่"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | ComplaintCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6D3CB] rounded-lg text-[#1C1917]"
              >
                <option value="all">ทุกหมวดหมู่</option>
                {COMPLAINT_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Master-Detail Admin Workspace */}
          {loadingCases ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 h-96 bg-white border border-[#E5E2DA] rounded-xl animate-pulse" />
              <div className="lg:col-span-7 h-96 bg-white border border-[#E5E2DA] rounded-xl animate-pulse" />
            </div>
          ) : complaints.length === 0 ? (
            <div className="bg-white border border-[#E5E2DA] rounded-xl p-12 text-center">
              <h2 className="font-display text-lg font-semibold text-[#1C1917] mb-1">
                ยังไม่มีเรื่องร้องเรียนในระบบ
              </h2>
              <p className="text-sm text-[#57534E] mb-5">
                เมื่อประชาชนส่งเรื่องร้องเรียนหรือขอความช่วยเหลือผ่าน LNT Care รายการจะปรากฏขึ้นที่นี่ทันทีแบบเรียลไทม์
              </p>
              <button
                type="button"
                onClick={() => onNavigate('submit')}
                className="px-4 py-2 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] cursor-pointer"
              >
                ทดลองส่งเรื่องร้องเรียน
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Queue Table */}
              <div className="lg:col-span-5 bg-white border border-[#E5E2DA] rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-[#E5E2DA] bg-[#FAF9F6] flex items-center justify-between text-xs text-[#57534E]">
                  <span className="font-medium">รายการเรื่องร้องเรียน</span>
                  <span className="tabular-nums">แสดง {filtered.length} รายการ</span>
                </div>
                <div className="divide-y divide-[#E5E2DA] max-h-[760px] overflow-y-auto">
                  {filtered.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#57534E]">
                      ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา
                    </div>
                  ) : (
                    filtered.map((item) => {
                      const active = selectedComplaint?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedId(item.id)}
                          className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                            active ? 'bg-[#F3F6FA]' : 'bg-white hover:bg-[#FAF9F6]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs mb-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono-tabular font-semibold text-[#1B365D] shrink-0">
                                {item.trackingCode}
                              </span>
                              {item.urgency !== 'normal' && (
                                <>
                                  <span aria-hidden="true" className="text-[#A8A29E]">
                                    ·
                                  </span>
                                  <span className={`font-semibold ${URGENCY_META[item.urgency].textClass}`}>
                                    {URGENCY_META[item.urgency].label}
                                  </span>
                                </>
                              )}
                            </div>
                            <span className={`font-medium shrink-0 ${STATUS_META[item.status].textClass}`}>
                              {STATUS_META[item.status].label}
                            </span>
                          </div>
                          <p className="font-display text-sm font-semibold text-[#1C1917] line-clamp-1 mb-1">
                            {item.subject}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#78716C]">
                            <span>{item.reporterName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.subdistrict}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatThaiDate(item.createdAt)}</span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Case Management & Q&A Assistance Panel */}
              <div className="lg:col-span-7">
                {selectedComplaint ? (
                  <div className="bg-white border border-[#E5E2DA] rounded-xl divide-y divide-[#E5E2DA]">
                    {/* Case Overview & Citizen PII */}
                    <div className="p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716C] mb-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-tabular font-semibold text-[#1B365D]">
                            {selectedComplaint.trackingCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{getCategoryLabel(selectedComplaint.category)}</span>
                        </div>
                        <span className="tabular-nums">
                          ส่งเรื่อง {formatThaiDateTime(selectedComplaint.createdAt)}
                        </span>
                      </div>

                      <h2 className="font-display text-xl font-semibold text-[#1C1917] mb-4">
                        {selectedComplaint.subject}
                      </h2>

                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 py-4 border-y border-[#E5E2DA] text-sm">
                        <div>
                          <dt className="text-xs text-[#78716C]">ผู้แจ้งเรื่อง</dt>
                          <dd className="text-[#1C1917] font-medium mt-0.5">
                            {selectedComplaint.reporterName}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#78716C]">ช่องทางติดต่อ</dt>
                          <dd className="text-[#1C1917] mt-0.5 flex flex-wrap items-center gap-x-2">
                            <span className="font-mono-tabular font-medium inline-flex items-center gap-1">
                              <Phone className="w-3.5 h-3.5 text-[#1B365D]" aria-hidden="true" />
                              {selectedComplaint.reporterPhone}
                            </span>
                            <span aria-hidden="true" className="text-[#A8A29E]">
                              ·
                            </span>
                            <span className="text-xs text-[#57534E] truncate">
                              {selectedComplaint.reporterEmail}
                            </span>
                          </dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-xs text-[#78716C]">พื้นที่และจุดเกิดเหตุ</dt>
                          <dd className="text-[#1C1917] mt-0.5">
                            {selectedComplaint.subdistrict}
                            {selectedComplaint.villageNo ? ` · ${selectedComplaint.villageNo}` : ''}
                            {' — '}
                            {selectedComplaint.locationDetail}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4">
                        <p className="text-xs text-[#78716C] mb-1">รายละเอียดเรื่องร้องเรียน</p>
                        <p className="text-sm text-[#1C1917] whitespace-pre-wrap leading-relaxed">
                          {selectedComplaint.description}
                        </p>
                      </div>
                    </div>

                    {/* Officer Status & Resolution Controls */}
                    <form onSubmit={(e) => void handleSaveCaseUpdate(e)} className="p-6 space-y-4 bg-[#FAF9F6]/60">
                      <h3 className="font-display text-base font-semibold text-[#1C1917]">
                        อัปเดตการดำเนินการและบันทึกสรุปผล (เจ้าหน้าที่)
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label htmlFor="adminStatus" className="block text-xs font-medium text-[#57534E] mb-1">
                            สถานะการดำเนินการ
                          </label>
                          <select
                            id="adminStatus"
                            value={editStatus}
                            onChange={(e) => setEditStatus(e.target.value as ComplaintStatus)}
                            className="w-full px-3 py-2 text-sm bg-white border border-[#D6D3CB] rounded-lg"
                          >
                            <option value="pending">รอรับเรื่อง</option>
                            <option value="in_progress">กำลังดำเนินการ</option>
                            <option value="awaiting_info">ขอข้อมูลเพิ่มเติม</option>
                            <option value="resolved">ดำเนินการเสร็จสิ้น</option>
                            <option value="closed">ปิดเรื่อง</option>
                          </select>
                        </div>

                        <div>
                          <label htmlFor="adminUrgency" className="block text-xs font-medium text-[#57534E] mb-1">
                            ระดับความเร่งด่วน
                          </label>
                          <select
                            id="adminUrgency"
                            value={editUrgency}
                            onChange={(e) => setEditUrgency(e.target.value as ComplaintUrgency)}
                            className="w-full px-3 py-2 text-sm bg-white border border-[#D6D3CB] rounded-lg"
                          >
                            <option value="normal">ปกติ</option>
                            <option value="urgent">เร่งด่วน</option>
                            <option value="emergency">ฉุกเฉิน</option>
                          </select>
                        </div>

                        <div>
                          <label htmlFor="adminOfficer" className="block text-xs font-medium text-[#57534E] mb-1">
                            เจ้าหน้าที่ / ฝ่ายรับผิดชอบ
                          </label>
                          <input
                            id="adminOfficer"
                            type="text"
                            maxLength={FIELD_LIMITS.OFFICER_NAME_MAX}
                            value={editOfficer}
                            onChange={(e) => setEditOfficer(e.target.value)}
                            placeholder="เช่น ปลัดอำเภอฝ่ายความมั่นคง"
                            className="w-full px-3 py-2 text-sm bg-white border border-[#D6D3CB] rounded-lg"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label htmlFor="adminResolution" className="text-xs font-medium text-[#57534E]">
                            สรุปผลการดำเนินการ / แนวทางการช่วยเหลือ (แสดงให้ผู้แจ้งเห็น)
                          </label>
                          <span className="text-xs text-[#78716C] tabular-nums">
                            {editResolution.length}/{FIELD_LIMITS.RESOLUTION_MAX}
                          </span>
                        </div>
                        <textarea
                          id="adminResolution"
                          rows={3}
                          maxLength={FIELD_LIMITS.RESOLUTION_MAX}
                          value={editResolution}
                          onChange={(e) => setEditResolution(e.target.value)}
                          placeholder="บันทึกผลการตรวจสอบ การประสานงานหน่วยงานพื้นที่ หรือผลลัพธ์การช่วยเหลือประชาชน..."
                          className="w-full px-3.5 py-2 text-sm bg-white border border-[#D6D3CB] rounded-lg leading-relaxed"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-[#15803D] inline-flex items-center gap-1">
                          {saveFeedback && (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              {saveFeedback}
                            </>
                          )}
                        </span>
                        <button
                          type="submit"
                          disabled={savingCase}
                          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          <Save className="w-4 h-4" aria-hidden="true" />
                          {savingCase ? 'กำลังบันทึก...' : 'บันทึกสถานะและสรุปผล'}
                        </button>
                      </div>
                    </form>

                    {/* Live Q&A Assistance Thread */}
                    <div className="p-6">
                      <CaseThread complaint={selectedComplaint} viewerRole="admin" />
                    </div>
                  </div>
                ) : (
                  <div className="bg-white border border-[#E5E2DA] rounded-xl p-10 text-center text-sm text-[#57534E]">
                    เลือกเรื่องร้องเรียนจากรายการทางด้านซ้ายเพื่อจัดการและตอบคำถามประชาชน
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      ) : (
        /* Admin Officer Management Tab */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-[#E5E2DA] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E2DA]">
              <h2 className="font-display text-base font-semibold text-[#1C1917]">
                รายชื่อเจ้าหน้าที่ผู้มีสิทธิ์เข้าถึงระบบ (Admin)
              </h2>
              <p className="text-xs text-[#78716C] mt-0.5">
                ผู้ดูแลหลักประจำระบบ: {BOOTSTRAPPED_ADMIN_EMAIL}
              </p>
            </div>

            {loadingOfficers ? (
              <div className="p-6 animate-pulse space-y-3">
                <div className="h-10 bg-[#EFECE5] rounded" />
                <div className="h-10 bg-[#EFECE5] rounded" />
              </div>
            ) : officers.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#57534E]">
                ยังไม่มีเจ้าหน้าที่เพิ่มเติมในรายการ (ปัจจุบันใช้งานผ่านบัญชีผู้ดูแลหลัก)
              </div>
            ) : (
              <div className="divide-y divide-[#E5E2DA]">
                {officers.map((officer) => (
                  <div
                    key={officer.uid}
                    className="px-6 py-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-sm font-semibold text-[#1C1917]">
                        {officer.officerName}
                      </p>
                      <p className="text-xs text-[#57534E] mt-0.5">
                        {officer.department} · {officer.email}
                      </p>
                      <p className="text-xs font-mono-tabular text-[#78716C] mt-0.5 truncate">
                        UID: {officer.uid}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRemoveOfficer(officer.uid)}
                      aria-label={`ลบสิทธิ์ ${officer.officerName}`}
                      className="p-2 text-[#78716C] hover:text-[#B91C1C] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => void handleAddOfficer(e)}
            className="lg:col-span-5 bg-white border border-[#E5E2DA] rounded-xl p-6 space-y-4"
          >
            <div>
              <h2 className="font-display text-base font-semibold text-[#1C1917] flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#1B365D]" aria-hidden="true" />
                เพิ่มสิทธิ์เจ้าหน้าที่อำเภอ
              </h2>
              <p className="text-xs text-[#78716C] mt-1">
                ระบุ Firebase UID ของเจ้าหน้าที่ที่เคยเข้าสู่ระบบ LNT Care แล้วเพื่อมอบสิทธิ์ดูแลและตอบคำถามประชาชน
              </p>
            </div>

            <div>
              <label htmlFor="offUid" className="block text-xs font-medium text-[#57534E] mb-1">
                Firebase User UID <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="offUid"
                type="text"
                required
                value={newOfficerUid}
                onChange={(e) => setNewOfficerUid(e.target.value)}
                placeholder="เช่น aBcDeFgHiJkLmN123456"
                className="w-full px-3 py-2 text-sm font-mono-tabular border border-[#D6D3CB] rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="offEmail" className="block text-xs font-medium text-[#57534E] mb-1">
                อีเมลเจ้าหน้าที่ <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="offEmail"
                type="email"
                required
                value={newOfficerEmail}
                onChange={(e) => setNewOfficerEmail(e.target.value)}
                placeholder="officer@example.com"
                className="w-full px-3 py-2 text-sm border border-[#D6D3CB] rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="offName" className="block text-xs font-medium text-[#57534E] mb-1">
                ชื่อ–ตำแหน่งเจ้าหน้าที่ <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="offName"
                type="text"
                required
                maxLength={FIELD_LIMITS.OFFICER_NAME_MAX}
                value={newOfficerName}
                onChange={(e) => setNewOfficerName(e.target.value)}
                placeholder="เช่น นางสาวสมหญิง รักษาการ (ปลัดอำเภอ)"
                className="w-full px-3 py-2 text-sm border border-[#D6D3CB] rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="offDept" className="block text-xs font-medium text-[#57534E] mb-1">
                กลุ่มงาน / ฝ่าย <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="offDept"
                type="text"
                required
                maxLength={FIELD_LIMITS.DEPARTMENT_MAX}
                value={newOfficerDept}
                onChange={(e) => setNewOfficerDept(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D6D3CB] rounded-lg"
              />
            </div>

            {officerError && (
              <p role="alert" className="text-xs text-[#B91C1C]">
                {officerError}
              </p>
            )}

            <button
              type="submit"
              disabled={savingOfficer}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {savingOfficer ? 'กำลังบันทึก...' : 'เพิ่มเจ้าหน้าที่ผู้ดูแล'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
