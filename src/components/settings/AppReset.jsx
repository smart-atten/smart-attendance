import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { clearAppStorage } from '../../domain/settings.js';
import SubPageHeader from './SubPageHeader.jsx';

const RESET_GROUPS = [
  { title: '계정 및 인증 정보', description: '로그인 연결 정보', items: ['자동 로그인 세션 및 인증 토큰'] },
  { title: '공지사항 기록', description: '이 기기에서 표시한 공지 상태', items: ['공지 즐겨찾기 목록', '공지 읽음 표시'] },
  { title: '환경 설정', description: '이 기기에 저장된 개인화 설정', items: ['세부 푸시 알림 수신 설정', '폰 변경 신청 임시 내역'] },
];

// SCR-015 앱 초기화: 이 앱이 브라우저에 저장한 값(smart-attendance.*)을 지우고 로그아웃합니다.
export default function AppReset({ onBack }) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [confirmed, setConfirmed] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const reset = () => {
    clearAppStorage();
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-full bg-[#F3F4F8] pb-8">
      <SubPageHeader title="앱 초기화" onBack={onBack} />

      <div className="px-4 pt-4 space-y-4">
        <section className="rounded-xl bg-red-50 border border-red-200 px-4 py-4 flex gap-3" role="note">
          <span className="w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0" aria-hidden="true">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" />
            </svg>
          </span>
          <div>
            <h2 className="text-[15px] font-semibold text-red-700">초기화 전 주의사항 안내</h2>
            <p className="mt-1 text-[12px] text-red-700/90 leading-relaxed">
              이 기기에 저장된 로그인 정보와 앱 설정이 모두 삭제되고, 다시 로그인해야 합니다.
            </p>
          </div>
        </section>

        <section className="rounded-xl bg-blue-50/70 border border-blue-100 px-4 py-3">
          <p className="text-[13px] font-medium text-[#0B2A6F]">서버 원본 데이터 보호 안내</p>
          <p className="mt-0.5 text-[12px] text-gray-600">서버에 저장된 출결 이력, 시간표, 문의 글은 삭제되지 않습니다.</p>
        </section>

        <div className="flex items-center justify-between px-1">
          <h2 className="text-[14px] font-semibold text-gray-900">삭제 대상 로컬 데이터</h2>
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] text-[#0B42A4]">총 {RESET_GROUPS.length}개 영역</span>
        </div>

        {RESET_GROUPS.map((group) => (
          <section key={group.title} className="bg-white rounded-xl border border-gray-200 px-4 py-3.5">
            <h3 className="text-[14px] font-semibold text-gray-900">{group.title}</h3>
            <p className="text-[12px] text-gray-500">{group.description}</p>
            <ul className="mt-2 rounded-lg bg-gray-50 px-3 py-2 space-y-1">
              {group.items.map((item) => (
                <li key={item} className="flex items-center gap-2 text-[12px] text-gray-700">
                  <span className="w-3.5 h-3.5 rounded-full border border-red-500 text-red-500 flex items-center justify-center text-[10px] leading-none" aria-hidden="true">−</span>
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ))}

        <label className="flex items-start gap-2 px-1 text-[12px] text-gray-700">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-0.5 accent-red-600" />
          위 내용을 확인했으며, 이 기기의 앱 데이터를 초기화합니다.
        </label>

        <button
          type="button"
          disabled={!confirmed}
          onClick={() => setDialogOpen(true)}
          className="h-11 w-full rounded-lg bg-red-600 text-white text-[14px] font-medium disabled:bg-gray-300"
        >
          앱 초기화
        </button>
      </div>

      {dialogOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center px-6" role="dialog" aria-modal="true" aria-labelledby="reset-dialog-title">
          <div className="w-full max-w-[320px] rounded-xl bg-white p-5 text-center">
            <h2 id="reset-dialog-title" className="text-[16px] font-semibold text-gray-900">정말 초기화할까요?</h2>
            <p className="mt-2 text-[13px] text-gray-600">삭제한 로컬 데이터는 되돌릴 수 없으며, 로그인 화면으로 이동합니다.</p>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setDialogOpen(false)} className="flex-1 h-10 rounded-lg bg-gray-100 text-[14px] text-gray-700">취소</button>
              <button type="button" onClick={reset} className="flex-1 h-10 rounded-lg bg-red-600 text-[14px] text-white">초기화</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
