import { useState } from 'react';
import { BLUETOOTH_ERROR, isBleScanSupported, scanNearbyDevices } from '../../domain/bluetooth.js';
import { rssiLevel } from '../../domain/settings.js';
import SubPageHeader from '../settings/SubPageHeader.jsx';

const SCAN_MS = 8000;

function SignalBars({ bars }) {
  return (
    <span className="flex items-end gap-0.5 h-4" aria-hidden="true">
      {[1, 2, 3, 4].map((level) => (
        <span key={level} className={`w-1 rounded-sm ${level <= bars ? 'bg-[#0B42A4]' : 'bg-gray-200'}`} style={{ height: `${level * 25}%` }} />
      ))}
    </span>
  );
}

// SCR-011 출결단말 감도확인: SCAN을 누르면 주변 블루투스 기기의 신호 세기를 보여줍니다.
export default function BeaconSensitivity({ onBack }) {
  const [scan, setScan] = useState({ state: 'idle', devices: [], error: null });
  const supported = isBleScanSupported();

  const start = async () => {
    setScan({ state: 'scanning', devices: [], error: null });
    try {
      const devices = await scanNearbyDevices(SCAN_MS, (partial) => setScan((prev) => ({ ...prev, devices: partial })));
      setScan({ state: 'done', devices, error: null });
    } catch (error) {
      setScan({ state: 'done', devices: [], error });
    }
  };

  const scanning = scan.state === 'scanning';

  return (
    <div className="min-h-full bg-[#F3F4F8] pb-8">
      <SubPageHeader title="출결단말 감도확인" onBack={onBack} />

      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3">
        <p className="flex-1 text-[12px] text-gray-700 leading-relaxed">
          오른쪽 SCAN 버튼을 누르면
          <br />
          주위의 출결 단말기를 검색합니다.
        </p>
        <button
          type="button"
          onClick={start}
          disabled={scanning}
          className="px-3 py-1.5 rounded-md text-[13px] font-bold text-[#2F80ED] hover:bg-blue-50 disabled:text-gray-400"
        >
          {scanning ? '검색 중…' : 'SCAN'}
        </button>
      </div>

      {!supported && scan.state === 'idle' && (
        <p className="mx-4 mt-4 rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
          현재 브라우저는 블루투스 주변 기기 검색을 지원하지 않을 수 있습니다. 비콘 인증은 블루투스 검색을 지원하는 앱·브라우저에서 확인해 주세요.
        </p>
      )}

      {scanning && scan.devices.length === 0 && (
        <p className="p-8 text-center text-[13px] text-gray-500" role="status">주위의 출결 단말기를 검색하고 있습니다…</p>
      )}

      {scan.devices.length > 0 && (
        <ul className="mx-4 mt-4 bg-white rounded-xl border border-gray-200 divide-y divide-gray-100" aria-live="polite">
          {scan.devices.map((device) => {
            const level = rssiLevel(device.rssi);
            return (
              <li key={device.id} className="px-4 py-3 flex items-center gap-3">
                <SignalBars bars={level.bars} />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-gray-900 truncate">{device.name}</p>
                  <p className="text-[11px] text-gray-400 truncate">{device.id}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[13px] font-semibold text-gray-800">{device.rssi} dBm</p>
                  <p className="text-[11px] text-gray-500">{level.label}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {scan.state === 'done' && scan.devices.length === 0 && (
        <div className="mx-4 mt-6 rounded-xl bg-white border border-gray-200 px-4 py-6 text-center" role="alert">
          <p className="text-[14px] font-medium text-gray-800">
            {scan.error?.code === BLUETOOTH_ERROR.UNSUPPORTED
              ? '이 브라우저에서는 출결 단말기를 검색할 수 없습니다.'
              : scan.error
                ? scan.error.message
                : '주위에서 출결 단말기를 찾지 못했습니다.'}
          </p>
          <p className="mt-1 text-[12px] text-gray-500">블루투스를 켜고 강의실 단말기 가까이에서 다시 시도해 주세요.</p>
        </div>
      )}

      {scan.state === 'done' && scan.devices.length > 0 && (
        <p className="mx-4 mt-3 text-[11px] text-gray-400">
          -70 dBm 이상이면 출결 인증이 안정적으로 동작합니다. 신호가 약하면 단말기 쪽으로 이동해 주세요.
        </p>
      )}
    </div>
  );
}
