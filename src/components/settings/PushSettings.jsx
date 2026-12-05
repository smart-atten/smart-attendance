import { useState } from 'react';
import { updateSettings } from '../../api/apiClient.js';
import { useAuth } from '../../auth/useAuth.js';
import { PUSH_GROUPS, loadPushPreferences, savePushPreferences } from '../../domain/settings.js';
import SubPageHeader, { Toggle } from './SubPageHeader.jsx';

// SCR-013 푸시 알림 설정
// 전체 푸시 여부는 서버(PATCH /api/me/settings, users.push_enabled)에 저장하고, 세부 항목은 이 기기에 저장합니다.
export default function PushSettings({ onBack }) {
  const { user, session, handleApiError } = useAuth();
  const [enabled, setEnabled] = useState(Boolean(user?.push_enabled));
  const [preferences, setPreferences] = useState(loadPushPreferences);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const changeMaster = async (next) => {
    const previous = enabled;
    setEnabled(next);
    setMessage(null);

    if (!session?.accessToken) {
      setMessage({ type: 'info', text: '개발 모드 로그인이라 서버에는 저장하지 않고 화면에만 반영했습니다.' });
      return;
    }
    setSaving(true);
    try {
      const saved = await updateSettings(session.accessToken, { pushEnabled: next });
      setEnabled(Boolean(saved?.pushEnabled ?? next));
      setMessage({ type: 'success', text: next ? '푸시 알림을 켰습니다.' : '푸시 알림을 껐습니다.' });
    } catch (error) {
      if (error?.status === 501) {
        setMessage({ type: 'info', text: '서버 저장 기능이 아직 준비 중이라 화면에만 반영했습니다.' });
        return;
      }
      handleApiError(error);
      setEnabled(previous);
      setMessage({ type: 'error', text: error?.message ?? '설정을 저장하지 못했습니다.' });
    } finally {
      setSaving(false);
    }
  };

  const changeItem = (key, value) => {
    setPreferences((prev) => {
      const next = { ...prev, [key]: value };
      savePushPreferences(next);
      return next;
    });
  };

  const messageStyle = {
    success: 'bg-green-50 text-green-700',
    info: 'bg-amber-50 text-amber-700',
    error: 'bg-red-50 text-red-700',
  };

  return (
    <div className="min-h-full bg-[#F3F4F8] pb-8">
      <SubPageHeader title="푸시 알림 설정" onBack={onBack} />

      <div className="px-4 pt-4 space-y-5">
        <section className="bg-white rounded-xl border border-gray-200 px-4 py-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-blue-50 text-[#0B42A4] flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 22a2.5 2.5 0 002.45-2h-4.9A2.5 2.5 0 0012 22zm7-6V11a7 7 0 00-5.5-6.84V3.5a1.5 1.5 0 00-3 0v.66A7 7 0 005 11v5l-2 2v1h18v-1l-2-2z" />
            </svg>
          </span>
          <div className="flex-1">
            <p className="text-[15px] font-semibold text-gray-900 flex items-center gap-2">
              전체 푸시 알림
              <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${enabled ? 'bg-blue-50 text-[#0B42A4]' : 'bg-gray-100 text-gray-500'}`}>
                {enabled ? '활성 중' : '꺼짐'}
              </span>
            </p>
            <p className="text-[12px] text-gray-500 mt-0.5">모든 알림의 수신 여부를 한 번에 켜거나 끌 수 있습니다.</p>
          </div>
          <Toggle checked={enabled} onChange={changeMaster} label="전체 푸시 알림" disabled={saving} />
        </section>

        {message && (
          <p className={`rounded-lg px-3 py-2 text-[12px] ${messageStyle[message.type]}`} role="status">{message.text}</p>
        )}

        {PUSH_GROUPS.map((group) => (
          <section key={group.title}>
            <div className="flex items-center justify-between px-1 pb-2">
              <h2 className="text-[14px] font-semibold text-gray-900">{group.title}</h2>
              <span className="text-[11px] text-gray-500">{group.badge}</span>
            </div>
            <ul className={`bg-white rounded-xl border border-gray-200 divide-y divide-gray-100 ${enabled ? '' : 'opacity-50'}`}>
              {group.items.map((item) => (
                <li key={item.key} className="px-4 py-3.5 flex items-center gap-3">
                  <div className="flex-1">
                    <p className="text-[14px] text-gray-900 flex items-center gap-1.5">
                      {item.label}
                      {item.recommended && <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10px] text-red-600">필수 권장</span>}
                    </p>
                    <p className="text-[12px] text-gray-500 mt-0.5">{item.description}</p>
                  </div>
                  <Toggle checked={preferences[item.key]} onChange={(value) => changeItem(item.key, value)} label={item.label} disabled={!enabled} />
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p className="px-1 text-[11px] text-gray-400 leading-relaxed">
          세부 알림 항목은 이 기기에만 저장됩니다. 전체 푸시 알림을 끄면 세부 항목과 관계없이 알림을 받지 않습니다.
        </p>
      </div>
    </div>
  );
}
