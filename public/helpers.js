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
  const response = await fetch('/api/errors/' + kind, { method: 'POST' });
  const data = await response.json();
  if (response.status !== 500 || data.kind !== kind || !data.error) {
    throw new Error(data.message || '예상한 오류 응답을 받지 못했습니다. HTTP ' + response.status);
  }
  const event = data.eventId ? ' · 이벤트 ID ' + data.eventId : ' · 이벤트 ID 없음';
  return 'HTTP 500 · ' + data.error + ': ' + data.message + event;
}
