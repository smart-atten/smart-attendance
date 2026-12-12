import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/useAuth.js';
import AppReset from '../components/settings/AppReset.jsx';
import DeviceChange from '../components/settings/DeviceChange.jsx';
import PushSettings from '../components/settings/PushSettings.jsx';
import { ChevronRight } from '../components/settings/SubPageHeader.jsx';
import { ROLE_LABELS } from '../domain/user.js';
import { maskName } from '../domain/settings.js';

const APP_VERSION = '1.0.4 (5)';

const MENUS = [
  { view: 'push', title: '푸시 알림 설정', description: '출결·공지·Q&A 답변 알림 수신 여부', icon: 'M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0a3 3 0 11-6 0' },
  { view: 'device', title: '폰 변경 신청', description: '새 휴대폰으로 출결 인증 기기 변경', icon: 'M8 3h8a1 1 0 011 1v16a1 1 0 01-1 1H8a1 1 0 01-1-1V4a1 1 0 011-1zm3 15h2' },
  { view: 'reset', title: '앱 초기화', description: '이 기기에 저장된 로그인·설정 정보 삭제', icon: 'M4 4v6h6M20 20v-6h-6M5.6 15A7 7 0 0018.4 17M18.4 9A7 7 0 005.6 7' },
];

// SCR-012 환경설정 (?view=push | device | reset 로 SCR-013~015 하위 화면)
export default function Settings() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get('view');
  const goMenu = () => setSearchParams({});

  if (view === 'push') return <PushSettings onBack={goMenu} />;
  if (view === 'device') return <DeviceChange onBack={goMenu} />;
  if (view === 'reset') return <AppReset onBack={goMenu} />;

  return (
    <div className="min-h-full bg-[#F3F4F8] pb-8">
      {user && (
        <section className="bg-white px-5 py-4 flex items-center gap-3 border-b border-gray-200">
          <span className="w-11 h-11 rounded-full bg-blue-50 text-[#0B42A4] flex items-center justify-center font-bold">
            {user.display_name?.[0] ?? '?'}
          </span>
          <div>
            <p className="text-[15px] font-semibold text-gray-900">
              {maskName(user.display_name)} <span className="text-[12px] font-normal text-gray-500">[{user.student_no}]</span>
            </p>
            <p className="text-[12px] text-gray-500">백석대학교 · {ROLE_LABELS[user.role] ?? user.role}</p>
          </div>
        </section>
      )}

      <h2 className="px-5 pt-5 pb-2 text-[12px] font-semibold text-gray-500">설정</h2>
      <ul className="bg-white border-y border-gray-200 divide-y divide-gray-100">
        {MENUS.map((menu) => (
          <li key={menu.view}>
            <button type="button" onClick={() => setSearchParams({ view: menu.view })} className="w-full px-5 py-4 flex items-center gap-3 text-left hover:bg-gray-50">
              <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${menu.view === 'reset' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-[#0B42A4]'}`}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                  <path d={menu.icon} />
                </svg>
              </span>
              <span className="flex-1">
                <span className="block text-[14px] font-medium text-gray-900">{menu.title}</span>
                <span className="block text-[12px] text-gray-500 mt-0.5">{menu.description}</span>
              </span>
              <ChevronRight />
            </button>
          </li>
        ))}
      </ul>

      <h2 className="px-5 pt-6 pb-2 text-[12px] font-semibold text-gray-500">앱 정보</h2>
      <dl className="bg-white border-y border-gray-200 divide-y divide-gray-100 text-[14px]">
        <div className="px-5 py-3.5 flex justify-between">
          <dt className="text-gray-700">앱 버전</dt>
          <dd className="text-gray-500">{APP_VERSION}</dd>
        </div>
      </dl>
    </div>
  );
}
