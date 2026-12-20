const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const countdownEl = document.getElementById('countdown');
const flashEl = document.getElementById('flash');
const filterSelect = document.getElementById('filterSelect');
const frameSelect = document.getElementById('frameSelect');
const mirrorBtn = document.getElementById('mirrorBtn');
const startBtn = document.getElementById('startBtn');
const retakeBtn = document.getElementById('retakeBtn');
const resultSection = document.getElementById('resultSection');
const resultImg = document.getElementById('resultImg');
const downloadBtn = document.getElementById('downloadBtn');

let isMirrored = true;
let currentFilter = 'none';
const TOTAL_PHOTOS = 3;

// 1. Nyalakan kamera saat halaman dibuka
async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false
    });
    video.srcObject = stream;
  } catch (err) {
    alert('Tidak bisa mengakses kamera. Pastikan izin kamera aktif dan dibuka lewat HTTPS / localhost.');
    console.error(err);
  }
}

// 2. Ubah filter live preview
filterSelect.addEventListener('change', (e) => {
  currentFilter = e.target.value;
  video.style.filter = currentFilter;
});

// 3. Toggle Mirror (Cermin)
mirrorBtn.addEventListener('click', () => {
  isMirrored = !isMirrored;
  video.classList.toggle('no-mirror', !isMirrored);
  mirrorBtn.textContent = `Mirror: ${isMirrored ? 'ON' : 'OFF'}`;
});

// Fungsi jeda waktu (helper)
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Efek flash kamera
async function triggerFlash() {
  flashEl.style.opacity = '1';
  await wait(120);
  flashEl.style.opacity = '0';
}

// 4. Jalankan sesi photobooth (3 foto berurutan)
startBtn.addEventListener('click', async () => {
  startBtn.disabled = true;
  resultSection.classList.add('hidden');

  const capturedFrames = [];

  for (let i = 0; i < TOTAL_PHOTOS; i++) {
    // Hitung mundur 3, 2, 1
    countdownEl.classList.remove('hidden');
    for (let sec = 3; sec > 0; sec--) {
      countdownEl.textContent = sec;
      await wait(1000);
    }
    countdownEl.classList.add('hidden');

    // Jepret!
    await triggerFlash();
    capturedFrames.push(captureSingleFrame());

    if (i < TOTAL_PHOTOS - 1) {
      await wait(600);
    }
  }

  // Gabungkan semua foto menjadi strip
  buildPhotoStrip(capturedFrames);
  startBtn.disabled = false;
});

// Ambil 1 frame dari video ke canvas sementara
function captureSingleFrame() {
  const tempCanvas = document.createElement('canvas');
  const w = video.videoWidth;
  const h = video.videoHeight;
  tempCanvas.width = w;
  tempCanvas.height = h;
  const tCtx = tempCanvas.getContext('2d');

  tCtx.filter = currentFilter;

  if (isMirrored) {
    tCtx.translate(w, 0);
    tCtx.scale(-1, 1);
  }

  tCtx.drawImage(video, 0, 0, w, h);
  return tempCanvas;
}

// Gabungkan 3 frame jadi 1 gambar strip vertikal dengan tema frame lucu
function buildPhotoStrip(frames) {
  const photoW = 600;
  const photoH = 450;
  const padding = 36;
  const gap = 22;
  const footerHeight = 110;

  canvas.width = photoW + padding * 2;
  canvas.height = padding + (photoH * TOTAL_PHOTOS) + (gap * (TOTAL_PHOTOS - 1)) + footerHeight;

  const selectedFrame = frameSelect.value;

  const themes = {
    white: {
      bg: '#ffffff', dot: '#fce7f3', text: '#be185d', date: '#888888',
      border: '#f9a8d4', label: 'MINI PHOTOBOOTH', stickers: ['✨', '💖', '✨']
    },
    pink: {
      bg: '#ffe4ec', dot: '#ffffff', text: '#db2777', date: '#9d174d',
      border: '#f472b6', label: 'STRAWBERRY BOOTH', stickers: ['🍓', '🎀', '💕']
    },
    blue: {
      bg: '#e0f2fe', dot: '#ffffff', text: '#0284c7', date: '#0369a1',
      border: '#7dd3fc', label: 'CLOUD NINE BOOTH', stickers: ['☁️', '⭐', '🫧']
    },
    cream: {
      bg: '#fef9c3', dot: '#fef08a', text: '#b45309', date: '#a16207',
      border: '#fde047', label: 'SWEET BUTTER DAY', stickers: ['🌼', '🧸', '🍯']
    },
    matcha: {
      bg: '#dcfce7', dot: '#ffffff', text: '#15803d', date: '#166534',
      border: '#86efac', label: 'MATCHA MOOD', stickers: ['🍵', '🍀', '✨']
    }
  };

  const theme = themes[selectedFrame] || themes.white;

  // 1. Gambar warna background frame
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 2. Motif polkadot
  ctx.fillStyle = theme.dot;
  for (let x = 20; x < canvas.width; x += 45) {
    for (let y = 20; y < canvas.height; y += 45) {
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Gambar tiap foto dengan sudut membulat & bingkai tipis
  frames.forEach((frame, index) => {
    const y = padding + index * (photoH + gap);

    ctx.save();
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, padding - 5, y - 5, photoW + 10, photoH + 10, 18);
    ctx.fill();
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    roundRect(ctx, padding, y, photoW, photoH, 14);
    ctx.clip();
    ctx.drawImage(frame, padding, y, photoW, photoH);
    ctx.restore();

    ctx.font = '34px sans-serif';
    ctx.textAlign = 'center';
    const sticker = theme.stickers[index % theme.stickers.length];
    const stickerX = index % 2 === 0 ? padding + photoW - 20 : padding + 20;
    ctx.fillText(sticker, stickerX, y + 36);
  });

  // 4. Teks judul & tanggal
  ctx.fillStyle = theme.text;
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  const today = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  ctx.fillText(theme.label, canvas.width / 2, canvas.height - 56);

  ctx.fillStyle = theme.date;
  ctx.font = '18px sans-serif';
  ctx.fillText(today, canvas.width / 2, canvas.height - 26);

  // 5. Stiker kiri & kanan teks bawah
  ctx.font = '26px sans-serif';
  ctx.fillText(theme.stickers[0], padding + 30, canvas.height - 42);
  ctx.fillText(theme.stickers[1], canvas.width - padding - 30, canvas.height - 42);

  const dataUrl = canvas.toDataURL('image/png');
  resultImg.src = dataUrl;
  downloadBtn.href = dataUrl;
  resultSection.classList.remove('hidden');
  resultSection.scrollIntoView({ behavior: 'smooth' });
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

retakeBtn.addEventListener('click', () => {
  resultSection.classList.add('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

startCamera();