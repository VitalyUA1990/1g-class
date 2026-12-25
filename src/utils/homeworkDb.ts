// Local IndexedDB storage for Nika's homework photos (100% offline on-device)

const DB_NAME = 'nika_1g_homework_photos_db';
const DB_VERSION = 1;
const STORE_NAME = 'photos';

function openPhotoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open photo database'));
  });
}

export async function compressPhotoToDataUrl(file: File, maxDim = 1280): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Не вдалося прочитати фото'));
    reader.readAsDataURL(file);
  });

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export async function saveHomeworkPhoto(taskId: string, dataUrl: string): Promise<void> {
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(dataUrl, taskId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Save failed'));
    });
    db.close();
  } catch {
    // Fallback to session/localStorage only if small
    try {
      localStorage.setItem(`nika_hw_photo_${taskId}`, dataUrl);
    } catch {
      // Ignore quota errors
    }
  }
}

export async function loadHomeworkPhoto(taskId: string): Promise<string | null> {
  try {
    const db = await openPhotoDb();
    const res = await new Promise<string | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(taskId);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    });
    db.close();
    if (res) return res;
  } catch {
    // Fallback below
  }
  try {
    return localStorage.getItem(`nika_hw_photo_${taskId}`);
  } catch {
    return null;
  }
}

export async function loadAllHomeworkPhotos(
  taskIds: string[]
): Promise<Record<string, string>> {
  const entries = await Promise.all(
    taskIds.map(async (id) => [id, await loadHomeworkPhoto(id)] as const)
  );
  const out: Record<string, string> = {};
  for (const [id, dataUrl] of entries) {
    if (dataUrl) out[id] = dataUrl;
  }
  return out;
}

export async function deleteHomeworkPhoto(taskId: string): Promise<void> {
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(taskId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // Ignore
  }
  try {
    localStorage.removeItem(`nika_hw_photo_${taskId}`);
  } catch {
    // Ignore
  }
}
