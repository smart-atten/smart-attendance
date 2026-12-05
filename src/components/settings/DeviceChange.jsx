import { useMemo, useState } from 'react';
import { useAuth } from '../../auth/useAuth.js';
import {
  DEVICE_CHANGE_LIMIT_PER_TERM,
  DEVICE_CHANGE_REASONS,
  describeDevice,
  loadDeviceRequests,
  saveDeviceRequests,
  validateDeviceChange,
} from '../../domain/settings.js';
import { formatNoticeDateTime } from '../../domain/notice.js';
import SubPageHeader from './SubPageHeader.jsx';

// SCR-014 폰 변경 신청
// 기기 변경 API가 아직 없으므로 신청 내역은 이 기기에 '접수 대기'로 저장합니다. 서버 API가 생기면 submit에서 호출하도록 바꿉니다.
export default function DeviceChange({ onBack }) {
  const { user } = useAuth();
  const device = useMemo(() => describeDevice(typeof navigator === 'undefined' ? '' : navigator.userAgent), []);
  const [requests, setRequests] = useState(loadDeviceRequests);
  const [form, setForm] = useState({ reason: '', detail: '', agreed: false });
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);

  const myRequests = requests.filter((request) => request.student_no === user?.student_no);
  const remaining = Math.max(0, DEVICE_CHANGE_LIMIT_PER_TERM - myRequests.length);

  const update = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setError('');
  };

  const submit = (event) => {
    event.preventDefault();
    const problem = remaining === 0 ? '이번 학기 변경 신청 횟수를 모두 사용했습니다. 학사운영팀에 문의해 주세요.' : validateDeviceChange(form);
    if (problem) {
      setError(problem);
      return;
    }
    const request = {
      request_id: `${Date.now()}`,
      student_no: user?.student_no ?? null,
      reason: form.reason,
      detail: form.detail.trim(),
      device: `${device.kind} · ${device.os} · ${device.browser}`,
      status: 'PENDING',
      requested_at: new Date().toISOString(),
    };
    const next = [request, ...requests];
    saveDeviceRequests(next);
    setRequests(next);
    setSubmitted(request);
    setForm({ reason: '', detail: '', agreed: false });
  };

  if (submitted) {
    return (
      <div className="min-h-full bg-[#F3F4F8]">
        <SubPageHeader title="폰 변경 신청" onBack={onBack} />
        <div className="px-6 py-12 text-center">
          <span className="mx-auto w-14 h-14 rounded-full bg-blue-50 text-[#0B42A4] flex items-center justify-center">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 13l4 4L19 7" />
            </svg>
          </span>
          <h2 className="mt-4 text-[17px] font-semibold text-gray-900">기기 변경 신청이 접수되었습니다</h2>
          <p className="mt-2 text-[13px] text-gray-600 leading-relaxed">
            학사운영팀 승인 후 새 기기로 다시 로그인하면 출결 인증 기기로 등록됩니다.
          </p>
          <p className="mt-1 text-[11px] text-amber-700">서버 연동 전이라 신청 내역은 이 기기에만 저장됩니다.</p>
          <button type="button" onClick={onBack} className="mt-6 h-11 w-full rounded-lg bg-[#0B338F] text-white text-[14px] font-medium">
            환경설정으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#F3F4F8] pb-8">
      <SubPageHeader title="폰 변경 신청" onBack={onBack} />

      <form onSubmit={submit} className="px-4 pt-4 space-y-5">
        <section className="rounded-xl bg-blue-50/70 border border-blue-100 px-4 py-4">
          <h2 className="text-[14px] font-semibold text-[#0B2A6F]">1인 1단말기 등록 원칙</h2>
          <p className="mt-1 text-[12px] text-gray-600 leading-relaxed">
            전자출석 및 학사 인증은 본인 소유의 1개 단말기에서만 가능합니다. 스마트폰을 새로 바꾸었거나 기기 변경이 필요하면 신청해 주세요.
          </p>
          <div className="mt-3 rounded-lg bg-white px-3 py-2 flex items-center justify-between text-[12px]">
            <span className="text-gray-600">이번 학기 잔여 변경 횟수</span>
            <span className="font-semibold text-[#0B42A4]">
              {remaining}회 / {DEVICE_CHANGE_LIMIT_PER_TERM}회
            </span>
          </div>
        </section>

        <section>
          <h2 className="px-1 pb-2 text-[14px] font-semibold text-gray-900">현재 사용 중인 기기</h2>
          <div className="bg-white rounded-xl border border-gray-200 px-4 py-4">
            <p className="text-[15px] font-semibold text-gray-900">{device.os} {device.kind}</p>
            <p className="text-[12px] text-gray-500 mt-0.5">{device.browser}에서 접속 중</p>
            <p className="mt-2 text-[11px] text-gray-400">학번 {user?.student_no ?? '-'}</p>
          </div>
        </section>

        <fieldset>
          <legend className="px-1 pb-2 text-[14px] font-semibold text-gray-900">
            변경 사유 선택 <span className="text-red-500">*</span>
          </legend>
          <div className="space-y-2">
            {DEVICE_CHANGE_REASONS.map((reason) => (
              <label key={reason.value} className={`flex items-center gap-3 rounded-xl border px-4 py-3 bg-white cursor-pointer ${form.reason === reason.value ? 'border-[#0B42A4]' : 'border-gray-200'}`}>
                <input
                  type="radio"
                  name="reason"
                  value={reason.value}
                  checked={form.reason === reason.value}
                  onChange={() => update({ reason: reason.value })}
                  className="accent-[#0B42A4]"
                />
                <span className="text-[13px] text-gray-800">{reason.label}</span>
              </label>
            ))}
          </div>
          <textarea
            value={form.detail}
            onChange={(event) => update({ detail: event.target.value })}
            maxLength={200}
            rows={3}
            placeholder={form.reason === 'OTHER' ? '변경 사유를 입력해 주세요.' : '추가로 전달할 내용이 있으면 입력해 주세요. (선택)'}
            className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-[13px] outline-none focus:border-[#0B42A4]"
          />
        </fieldset>

        <label className="flex items-start gap-2 px-1 text-[12px] text-gray-700">
          <input type="checkbox" checked={form.agreed} onChange={(event) => update({ agreed: event.target.checked })} className="mt-0.5 accent-[#0B42A4]" />
          승인되면 기존 기기의 출결 인증이 해제되는 것에 동의합니다.
        </label>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700" role="alert">{error}</p>}

        <button type="submit" className="h-11 w-full rounded-lg bg-[#0B338F] text-white text-[14px] font-medium disabled:opacity-50" disabled={remaining === 0}>
          기기 변경 신청하기
        </button>

        {myRequests.length > 0 && (
          <section>
            <h2 className="px-1 pb-2 text-[14px] font-semibold text-gray-900">신청 내역</h2>
            <ul className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
              {myRequests.map((request) => (
                <li key={request.request_id} className="px-4 py-3 text-[12px]">
                  <div className="flex justify-between">
                    <span className="text-gray-800">{DEVICE_CHANGE_REASONS.find((r) => r.value === request.reason)?.label}</span>
                    <span className="text-amber-600 font-medium">접수 대기</span>
                  </div>
                  <p className="text-gray-400 mt-0.5">{formatNoticeDateTime(request.requested_at)} · {request.device}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </form>
    </div>
  );
}
