/**
 * Reads Thai/English text from a slip photo inside the browser; the image never leaves the device.
 * About 5 MB is downloaded from this site the first time, then cached.
 */
import workerUrl from 'tesseract.js/dist/worker.min.js?url';
import coreUrl from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url';
import thaUrl from '@tesseract.js-data/tha/4.0.0_best_int/tha.traineddata.gz?url';
import engUrl from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url';
import { normalizeImageFile } from './fileIntake';

const LIMIT_MS = 60_000;
const IDLE_MS = 90_000;
let workerPromise = null;
let idleTimer = null;

const abs = (url) => new URL(url, window.location.href).href;

// tesseract.js wants one folder with plain "<lang>.traineddata.gz" names; vite.config.js emits both files that way.
// (Passing the bytes directly fails: it then uses the bytes as the language name.)
const LANGS = [thaUrl, engUrl].map((url) => url.split('/').pop().split('.')[0]).join('+');
const LANG_PATH = abs(thaUrl).replace(/\/[^/]*$/, '');

function getWorker() {
  if (!workerPromise) {
    workerPromise = import('tesseract.js')
      .then((mod) => (mod.createWorker || mod.default.createWorker)(LANGS, 1, { workerPath: abs(workerUrl), corePath: abs(coreUrl), langPath: LANG_PATH, cacheMethod: 'none' }))
      .catch((err) => {
        workerPromise = null;
        throw err;
      });
  }
  return workerPromise;
}

function releaseWhenIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    const old = workerPromise;
    workerPromise = null;
    old?.then((w) => w.terminate()).catch(() => {});
  }, IDLE_MS);
}

export async function readSlipText(file) {
  clearTimeout(idleTimer);
  let timer;
  try {
    const read = async () => {
      const image = await normalizeImageFile(file, { maxEdge: 2000, quality: 0.92, maxBytes: 1024 * 1024 });
      const worker = await getWorker();
      const { data } = await worker.recognize(image);
      return data?.text || '';
    };
    const limit = new Promise((resolve) => {
      timer = setTimeout(() => resolve(''), LIMIT_MS);
    });
    return await Promise.race([read(), limit]);
  } finally {
    clearTimeout(timer);
    releaseWhenIdle();
  }
}
