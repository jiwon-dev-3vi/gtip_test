export async function failDatabaseQuery() {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('gtip-frontend-react', 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    db.transaction('gtip_missing_measurements', 'readonly');
  } finally {
    db.close();
  }
}
