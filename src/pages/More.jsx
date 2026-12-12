import { useSearchParams } from 'react-router-dom';
import AttendanceTest from '../components/more/AttendanceTest.jsx';
import BeaconSensitivity from '../components/more/BeaconSensitivity.jsx';
import { ChevronRight } from '../components/settings/SubPageHeader.jsx';

const MENUS = [
  {
    view: 'test',
    title: '출결 테스트',
    description: '강의실에서 출결 인증이 정상 동작하는지 미리 확인',
    icon: 'M9 12l2 2 4-4M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z',
  },
  {
    view: 'sensitivity',
    title: '출결단말 감도확인',
    description: '주변 출결 단말기(비콘)의 신호 세기 확인',
    icon: 'M2 12h2M20 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M12 8a4 4 0 100 8 4 4 0 000-8zM5.6 18.4L7 17M17 7l1.4-1.4',
  },
];

// SCR-009 더보기 (?view=test | sensitivity 로 SCR-010, SCR-011 하위 화면)
export default function More() {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get('view');
  const goMenu = () => setSearchParams({});

  if (view === 'test') return <AttendanceTest onBack={goMenu} />;
  if (view === 'sensitivity') return <BeaconSensitivity onBack={goMenu} />;

  return (
    <div className="min-h-full bg-[#F3F4F8] px-4 py-5">
      <ul className="space-y-3">
        {MENUS.map((menu) => (
          <li key={menu.view}>
            <button
              type="button"
              onClick={() => setSearchParams({ view: menu.view })}
              className="w-full bg-white rounded-xl border border-gray-200 px-4 py-4 flex items-center gap-3 text-left hover:border-[#0B42A4]/40 transition"
            >
              <span className="w-11 h-11 rounded-full bg-blue-50 text-[#0B42A4] flex items-center justify-center shrink-0">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                  <path d={menu.icon} />
                </svg>
              </span>
              <span className="flex-1">
                <span className="block text-[15px] font-semibold text-gray-900">{menu.title}</span>
                <span className="block text-[12px] text-gray-500 mt-0.5">{menu.description}</span>
              </span>
              <ChevronRight />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
