import { record, requestServerError } from './helpers.js';

const cases = [
  { id: 'server', label: '서버 예외', detail: 'API 요청 처리 중 예외를 발생시킵니다.' },
  { id: 'database', label: 'PostgreSQL 조회 오류', detail: 'PostgreSQL에 없는 테이블을 조회합니다.' }
];

for (const scenario of cases) {
  const button = document.createElement('button');
  button.type = 'button';
  const label = document.createElement('strong');
  label.textContent = scenario.label;
  const detail = document.createElement('small');
  detail.textContent = scenario.detail;
  button.append(label, detail);
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      record(await requestServerError(scenario.id));
    } catch (error) {
      record('요청 확인 필요 · ' + error.message);
    } finally {
      button.disabled = false;
    }
  });
  document.querySelector('#actions').append(button);
}
