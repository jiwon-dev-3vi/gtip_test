export function record(message) {
  const list = document.querySelector('#history');
  const item = document.createElement('li');
  const time = document.createElement('time');
  const now = new Date();
  time.dateTime = now.toISOString();
  time.textContent = now.toLocaleTimeString('ko-KR');
  item.append(time, document.createTextNode(message));
  list.prepend(item);
  if (list.children.length > 10) list.lastElementChild.remove();
}

export async function requestServerError(kind) {
  const url = '/api/errors/' + kind + (kind === 'server' ? '?metric=humidity' : '');
  const response = await fetch(url, { method: 'POST' });
  if (response.status === 503) return 'HTTP 503 · 데이터베이스 연결 설정을 확인하세요.';
  return 'HTTP ' + response.status + ' · ' + (kind === 'server' ? '측정 항목 상세' : '측정 데이터 조회');
}
