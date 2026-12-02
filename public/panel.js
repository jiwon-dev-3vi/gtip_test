import { record, requestServerError } from './helpers.js';

const cases = [
  { id: 'server', label: '습도 항목 상세 보기', detail: '서버에서 선택한 측정 항목을 찾아 이름을 표시합니다.' },
  { id: 'database', label: '측정 건수 조회', detail: 'PostgreSQL에서 측정 건수를 집계합니다.' }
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
