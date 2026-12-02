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
