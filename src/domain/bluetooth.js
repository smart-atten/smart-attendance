// 출결 테스트(SCR-010)·출결단말 감도확인(SCR-011)용 블루투스 검색.
// 브라우저의 Web Bluetooth 주변 기기 검색(requestLEScan)은 Chrome 실험 기능이라 대부분의 브라우저에서 지원하지 않습니다.
// 지원하지 않으면 UNSUPPORTED 오류를 던지고, 화면은 안내 문구를 보여줍니다.

export const BLUETOOTH_ERROR = /** @type {const} */ ({
  UNSUPPORTED: 'UNSUPPORTED',
  DENIED: 'DENIED',
});

export function isBleScanSupported() {
  return typeof navigator !== 'undefined' && typeof navigator.bluetooth?.requestLEScan === 'function';
}

/**
 * 주변 블루투스 기기를 일정 시간 검색해 기기별 가장 강한 신호를 돌려줍니다.
 * @param {number} durationMs 검색 시간
 * @param {(devices: { id: string, name: string, rssi: number }[]) => void} [onUpdate] 검색 중 결과가 바뀔 때마다 호출
 * @returns {Promise<{ id: string, name: string, rssi: number }[]>} 신호가 강한 순서
 */
export async function scanNearbyDevices(durationMs = 5000, onUpdate) {
  if (!isBleScanSupported()) {
    const error = new Error('이 브라우저에서는 블루투스 주변 기기 검색을 지원하지 않습니다.');
    error.code = BLUETOOTH_ERROR.UNSUPPORTED;
    throw error;
  }

  let scan;
  try {
    scan = await navigator.bluetooth.requestLEScan({ acceptAllAdvertisements: true });
  } catch (cause) {
    const error = new Error('블루투스 검색 권한이 거부되었습니다. 블루투스가 켜져 있는지 확인해 주세요.');
    error.code = BLUETOOTH_ERROR.DENIED;
    error.cause = cause;
    throw error;
  }

  const found = new Map();
  const sorted = () => [...found.values()].sort((a, b) => b.rssi - a.rssi);
  const handle = (event) => {
    if (typeof event.rssi !== 'number') return;
    const id = event.device?.id ?? 'unknown';
    const previous = found.get(id);
    if (!previous || event.rssi > previous.rssi) {
      found.set(id, { id, name: event.device?.name || event.name || '이름 없는 기기', rssi: event.rssi });
      onUpdate?.(sorted());
    }
  };

  navigator.bluetooth.addEventListener('advertisementreceived', handle);
  try {
    await new Promise((resolve) => setTimeout(resolve, durationMs));
  } finally {
    navigator.bluetooth.removeEventListener('advertisementreceived', handle);
    scan.stop();
  }
  return sorted();
}
