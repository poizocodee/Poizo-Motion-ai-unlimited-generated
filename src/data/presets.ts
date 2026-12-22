import type { MotionPreset } from '../types/studio';

export const MOTION_PRESETS: MotionPreset[] = [
  {
    id: 'kacaurus-forest-story',
    title: 'Ekosistem Hutan (Kacaurus)',
    category: 'Kacaurus / Kurzgesagt',
    mode: 'canvas2d',
    style: 'kacaurus',
    aspect: '16:9',
    duration: 16,
    accentColor: '#2EC4B6',
    musicPreset: 'ambient',
    description: 'Animasi edukasi flat-vector 3 babak ala Kurzgesagt (tanpa luar angkasa): kanopi hutan berlapis dengan burung terbang, jaringan akar bercahaya bawah tanah, dan siklus hujan lembah.',
    narrationSuggestion: 'Di balik tenangnya hutan hijau, jutaan kehidupan saling terhubung. Cahaya matahari memberi energi pada dedaunan, sementara di bawah tanah, akar dan jamur bertukar nutrisi. Uap air lalu naik membentuk awan dan turun kembali sebagai hujan yang menghidupkan lembah.',
    layers: [],
    scenes: [
      {
        id: 'kf-scene-1',
        title: 'Kanopi & Cahaya',
        summary: 'Pagi di hutan flat-vector berlapis dengan sinar matahari, awan, pohon bertingkat, dan burung terbang.',
        startTime: 0,
        endTime: 5.5,
        mode: 'canvas2d',
        status: 'ready',
        narration: 'Di balik tenangnya hutan hijau, cahaya matahari menyalakan kehidupan di setiap helai daun.',
        layers: [
          {
            id: 'kf1-tag',
            type: 'text',
            name: 'Label Babak',
            visible: true,
            x: 0.28,
            y: 0.16,
            startTime: 0.2,
            endTime: 5.2,
            opacity: 1,
            rotation: 0,
            animation: 'pop',
            text: 'BABAK 01 · KANOPI',
            fontSize: 3.1,
            fontWeight: 700,
            fontFamily: 'mono',
            textStyle: 'pill',
            color: '#FFFFFF',
            accentColor: '#2EC4B6',
            bgColor: 'rgba(11, 28, 36, 0.78)',
            borderColor: '#2EC4B6',
            align: 'center',
          },
          {
            id: 'kf1-title',
            type: 'text',
            name: 'Judul Utama',
            visible: true,
            x: 0.34,
            y: 0.34,
            startTime: 0.3,
            endTime: 5.3,
            opacity: 1,
            rotation: 0,
            animation: 'slide-up',
            text: 'Hutan yang Hidup',
            subtext: 'Energi matahari menjadi napas pertama bumi',
            fontSize: 8.2,
            fontWeight: 700,
            fontFamily: 'display',
            textStyle: 'shadow',
            color: '#FFFFFF',
            accentColor: '#FFB347',
            bgColor: 'transparent',
            borderColor: '',
            align: 'left',
          },
        ],
        code: `const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, p) => a + (b - a) * p;
const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const easeInOutQuart = (x) => (x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2);

function drawVectorCloud(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-s, -s * 0.24, s * 2, s * 0.52, s * 0.26);
  ctx.arc(-s * 0.38, -s * 0.2, s * 0.34, 0, Math.PI * 2);
  ctx.arc(s * 0.12, -s * 0.34, s * 0.44, 0, Math.PI * 2);
  ctx.arc(s * 0.55, -s * 0.14, s * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLayeredTree(ctx, x, y, s, hColor, shadeColor, rimColor, sway) {
  ctx.save();
  ctx.translate(x, y);
  // Batang dengan bayangan flat diagonal
  ctx.fillStyle = '#5C3A31';
  ctx.beginPath();
  ctx.roundRect(-s * 0.12, -s * 0.9, s * 0.24, s * 0.95, s * 0.06);
  ctx.fill();
  ctx.fillStyle = '#3E2520';
  ctx.fillRect(0, -s * 0.9, s * 0.12, s * 0.95);

  ctx.rotate(sway);
  // Kanopi bawah
  ctx.fillStyle = shadeColor;
  ctx.beginPath();
  ctx.arc(s * 0.06, -s * 1.15, s * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hColor;
  ctx.beginPath();
  ctx.arc(-s * 0.05, -s * 1.22, s * 0.56, 0, Math.PI * 2);
  ctx.fill();
  // Kanopi atas + rim light kontras
  ctx.fillStyle = hColor;
  ctx.beginPath();
  ctx.arc(s * 0.14, -s * 1.62, s * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = Math.max(2, s * 0.065);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-s * 0.05, -s * 1.22, s * 0.5, Math.PI * 1.08, Math.PI * 1.68);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(s * 0.14, -s * 1.62, s * 0.36, Math.PI * 1.08, Math.PI * 1.72);
  ctx.stroke();
  ctx.restore();
}

function drawBird(ctx, x, y, s, flap, col1, col2) {
  ctx.save();
  ctx.translate(x, y);
  // Ekor
  ctx.fillStyle = col2;
  ctx.beginPath();
  ctx.moveTo(-s * 0.6, 0);
  ctx.lineTo(-s * 1.15, -s * 0.25);
  ctx.lineTo(-s * 1.05, s * 0.2);
  ctx.closePath();
  ctx.fill();
  // Badan
  ctx.fillStyle = col1;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.62, s * 0.34, -0.08, 0, Math.PI * 2);
  ctx.fill();
  // Sayap belakang & depan mengepak
  ctx.fillStyle = col2;
  ctx.beginPath();
  ctx.moveTo(-s * 0.1, -s * 0.06);
  ctx.quadraticCurveTo(s * 0.1, -s * (0.95 + flap * 0.5), -s * 0.48, -s * (0.75 + flap * 0.65));
  ctx.quadraticCurveTo(-s * 0.42, -s * 0.25, -s * 0.1, -s * 0.06);
  ctx.fill();
  // Kepala & paruh
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(s * 0.38, -s * 0.1, s * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(s * 0.41, -s * 0.1, s * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFB347';
  ctx.beginPath();
  ctx.moveTo(s * 0.56, -s * 0.12);
  ctx.lineTo(s * 0.88, -s * 0.02);
  ctx.lineTo(s * 0.56, s * 0.09);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function renderFrame(ctx, t, duration, width, height) {
  const unit = Math.min(width, height);
  const camZoom = lerp(1.0, 1.07, easeInOutQuart(seg(t, 0, duration)));
  const camPanX = lerp(-width * 0.015, width * 0.02, easeInOutQuart(seg(t, 0, duration)));

  ctx.save();
  ctx.translate(width * 0.5 + camPanX, height * 0.5);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-width * 0.5, -height * 0.5);

  // Langit pagi flat-vector oversized (aman kamera zoom/pan)
  const sky = ctx.createLinearGradient(0, -height * 0.2, 0, height * 1.1);
  sky.addColorStop(0, '#0F2B46');
  sky.addColorStop(0.42, '#1D5E7A');
  sky.addColorStop(0.76, '#4EA8DE');
  sky.addColorStop(1, '#FDE68A');
  ctx.fillStyle = sky;
  ctx.fillRect(-width * 0.25, -height * 0.25, width * 1.5, height * 1.5);

  // Matahari geometris + halo bertingkat
  const sunEnter = easeOutBack(seg(t, 0, 1.1));
  const sunX = width * 0.78;
  const sunY = lerp(height * 0.54, height * 0.26, easeOutExpo(seg(t, 0, 2.2)));
  const sunR = unit * 0.11 * Math.max(0.1, sunEnter);
  for (let i = 3; i >= 1; i--) {
    ctx.fillStyle = 'rgba(255, 214, 102, ' + (0.09 * (4 - i)) + ')';
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * (1 + i * 0.52 + Math.sin(t * 2 + i) * 0.04), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#FFE066';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // Sinar matahari diagonal (god rays)
  ctx.save();
  ctx.translate(sunX, sunY);
  for (let r = 0; r < 4; r++) {
    const ang = 2.05 + r * 0.17 + Math.sin(t * 0.7 + r) * 0.02;
    ctx.save();
    ctx.rotate(ang);
    const rg = ctx.createLinearGradient(0, 0, width * 1.1, 0);
    rg.addColorStop(0, 'rgba(255, 238, 173, 0.22)');
    rg.addColorStop(1, 'rgba(255, 238, 173, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, -unit * 0.02);
    ctx.lineTo(width * 1.1, -unit * 0.11);
    ctx.lineTo(width * 1.1, unit * 0.08);
    ctx.lineTo(0, unit * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Awan vektor bergerak parallax
  drawVectorCloud(ctx, width * 0.18 + t * width * 0.018, height * 0.22, unit * 0.11, 'rgba(255,250,240,0.88)');
  drawVectorCloud(ctx, width * 0.58 - t * width * 0.012, height * 0.16, unit * 0.085, 'rgba(232,248,255,0.75)');

  // Bukit belakang parallax
  ctx.fillStyle = '#1B6B68';
  ctx.beginPath();
  ctx.moveTo(-width * 0.25, height * 1.2);
  ctx.lineTo(-width * 0.25, height * 0.68);
  ctx.bezierCurveTo(width * 0.12, height * 0.44, width * 0.38, height * 0.72, width * 0.66, height * 0.56);
  ctx.bezierCurveTo(width * 0.88, height * 0.43, width * 1.08, height * 0.62, width * 1.25, height * 0.52);
  ctx.lineTo(width * 1.25, height * 1.2);
  ctx.closePath();
  ctx.fill();

  // Bukit tengah lebih cerah
  ctx.fillStyle = '#2EC4B6';
  ctx.beginPath();
  ctx.moveTo(-width * 0.25, height * 1.2);
  ctx.lineTo(-width * 0.25, height * 0.74);
  ctx.bezierCurveTo(width * 0.2, height * 0.6, width * 0.5, height * 0.8, width * 0.82, height * 0.64);
  ctx.bezierCurveTo(width * 0.98, height * 0.57, width * 1.1, height * 0.68, width * 1.25, height * 0.66);
  ctx.lineTo(width * 1.25, height * 1.2);
  ctx.closePath();
  ctx.fill();

  // Deretan pohon flat-vector bergoyang lembut
  const trees = [
    { x: 0.12, y: 0.84, s: 0.16, c1: '#19A974', c2: '#0E7351', r: '#A7F3D0', d: 0.05 },
    { x: 0.24, y: 0.86, s: 0.11, c1: '#FF6B6B', c2: '#C4454B', r: '#FFD166', d: 0.15 },
    { x: 0.62, y: 0.83, s: 0.14, c1: '#21B573', c2: '#117A4D', r: '#D9F99D', d: 0.25 },
    { x: 0.76, y: 0.86, s: 0.2, c1: '#1B9E77', c2: '#0E6049', r: '#6EE7B7', d: 0.1 },
    { x: 0.9, y: 0.89, s: 0.15, c1: '#FFB347', c2: '#CC7A1E', r: '#FEF08A', d: 0.3 },
  ];
  for (let i = 0; i < trees.length; i++) {
    const tr = trees[i];
    const pop = Math.max(0.01, easeOutBack(seg(t, tr.d, tr.d + 0.85)));
    const sway = Math.sin(t * 1.7 + i * 1.3) * 0.035;
    drawLayeredTree(ctx, width * tr.x, height * tr.y, unit * tr.s * pop, tr.c1, tr.c2, tr.r, sway);
  }

  // Tanah depan gelap kontras
  ctx.fillStyle = '#0D3B38';
  ctx.beginPath();
  ctx.moveTo(-width * 0.25, height * 1.25);
  ctx.lineTo(-width * 0.25, height * 0.86);
  ctx.bezierCurveTo(width * 0.25, height * 0.78, width * 0.68, height * 0.91, width * 1.25, height * 0.82);
  ctx.lineTo(width * 1.25, height * 1.25);
  ctx.closePath();
  ctx.fill();

  // Burung flat-vector terbang melintasi layar dengan kepakan sayap
  const bx1 = lerp(-width * 0.1, width * 1.05, seg(t, 0.2, duration * 0.95));
  const by1 = height * 0.34 + Math.sin(t * 3.1) * unit * 0.04;
  drawBird(ctx, bx1, by1, unit * 0.055, Math.sin(t * 12), '#FF6B6B', '#C83E4D');

  const bx2 = lerp(width * 0.12, width * 1.15, seg(t, 0.6, duration));
  const by2 = height * 0.44 + Math.cos(t * 2.7 + 1) * unit * 0.03;
  drawBird(ctx, bx2, by2, unit * 0.04, Math.sin(t * 14 + 1.5), '#9B5DE5', '#6B35B5');

  // Partikel serbuk sari bercahaya
  for (let i = 0; i < 18; i++) {
    const px = ((i * 0.193 + t * (0.015 + (i % 4) * 0.005)) % 1.1 - 0.05) * width;
    const py = ((i * 0.317 + Math.sin(t * 1.3 + i) * 0.05) % 0.8 + 0.08) * height;
    ctx.fillStyle = 'rgba(255, 243, 176, ' + (0.3 + 0.4 * Math.sin(t * 3 + i)) + ')';
    ctx.beginPath();
    ctx.arc(px, py, unit * (0.004 + (i % 3) * 0.002), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}`,
      },
      {
        id: 'kf-scene-2',
        title: 'Jaringan Akar Bawah Tanah',
        summary: 'Potongan penampang tanah warna terakota dengan jaringan akar dan jamur bercahaya saling mengirim sinyal.',
        startTime: 5.5,
        endTime: 11,
        mode: 'canvas2d',
        status: 'ready',
        narration: 'Di bawah tanah, akar dan jaringan jamur saling bertukar nutrisi seperti internet alami hutan.',
        layers: [
          {
            id: 'kf2-tag',
            type: 'text',
            name: 'Label Babak 2',
            visible: true,
            x: 0.5,
            y: 0.14,
            startTime: 0.2,
            endTime: 5.2,
            opacity: 1,
            rotation: 0,
            animation: 'pop',
            text: 'BABAK 02 · BAWAH TANAH',
            fontSize: 3.0,
            fontWeight: 700,
            fontFamily: 'mono',
            textStyle: 'pill',
            color: '#FFFFFF',
            accentColor: '#9B5DE5',
            bgColor: 'rgba(28, 16, 40, 0.82)',
            borderColor: '#9B5DE5',
            align: 'center',
          },
          {
            id: 'kf2-title',
            type: 'text',
            name: 'Judul Babak 2',
            visible: true,
            x: 0.5,
            y: 0.83,
            startTime: 0.25,
            endTime: 5.3,
            opacity: 1,
            rotation: 0,
            animation: 'slide-up',
            text: 'Internet Alami Akar',
            subtext: 'Sinyal nutrisi mengalir di antara pohon',
            fontSize: 7.4,
            fontWeight: 700,
            fontFamily: 'display',
            textStyle: 'shadow',
            color: '#FFFFFF',
            accentColor: '#2EC4B6',
            bgColor: 'transparent',
            borderColor: '',
            align: 'center',
          },
        ],
        code: `const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));

function bezierPt(p0, p1, p2, p3, u) {
  const m = 1 - u;
  return {
    x: m*m*m*p0.x + 3*m*m*u*p1.x + 3*m*u*u*p2.x + u*u*u*p3.x,
    y: m*m*m*p0.y + 3*m*m*u*p1.y + 3*m*u*u*p2.y + u*u*u*p3.y,
  };
}

function renderFrame(ctx, t, duration, width, height) {
  const unit = Math.min(width, height);
  const surfaceY = height * 0.28;

  // Langit tipis di atas penampang
  const sky = ctx.createLinearGradient(0, 0, 0, surfaceY);
  sky.addColorStop(0, '#4EA8DE');
  sky.addColorStop(1, '#A8E6CF');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, surfaceY + 4);

  // Lapisan tanah berlapis warna hangat Kurzgesagt
  const strata = [
    { y: 0.28, c: '#7F4F24' },
    { y: 0.36, c: '#582F0E' },
    { y: 0.56, c: '#3B1F2B' },
    { y: 0.78, c: '#1E1128' },
  ];
  for (let i = 0; i < strata.length; i++) {
    ctx.fillStyle = strata[i].c;
    ctx.beginPath();
    ctx.moveTo(0, height * strata[i].y);
    for (let x = 0; x <= width; x += width / 8) {
      const wave = Math.sin(x * 0.008 + i * 2.1) * unit * 0.025;
      ctx.lineTo(x, height * strata[i].y + wave);
    }
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
  }

  // Batang dua pohon di kiri & kanan atas permukaan
  const t1x = width * 0.24;
  const t2x = width * 0.76;
  ctx.fillStyle = '#9C6644';
  ctx.fillRect(t1x - unit * 0.04, 0, unit * 0.08, surfaceY + unit * 0.02);
  ctx.fillRect(t2x - unit * 0.05, 0, unit * 0.1, surfaceY + unit * 0.02);
  // Rumput atas
  ctx.fillStyle = '#2EC4B6';
  ctx.fillRect(0, surfaceY - unit * 0.018, width, unit * 0.036);

  // Akar & benang jamur glowing (kurva bezier terhubung)
  const paths = [
    [{x:t1x,y:surfaceY},{x:width*0.24,y:height*0.58},{x:width*0.42,y:height*0.48},{x:width*0.5,y:height*0.62}],
    [{x:width*0.5,y:height*0.62},{x:width*0.58,y:height*0.74},{x:width*0.74,y:height*0.56},{x:t2x,y:surfaceY}],
    [{x:t1x,y:surfaceY},{x:width*0.18,y:height*0.5},{x:width*0.35,y:height*0.76},{x:width*0.62,y:height*0.7}],
    [{x:t2x,y:surfaceY},{x:width*0.82,y:height*0.5},{x:width*0.68,y:height*0.74},{x:width*0.5,y:height*0.62}],
    [{x:t1x,y:surfaceY},{x:width*0.34,y:height*0.42},{x:width*0.64,y:height*0.42},{x:t2x,y:surfaceY}],
  ];

  const drawProg = easeOutExpo(seg(t, 0, 1.8));
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < paths.length; i++) {
    const [p0, p1, p2, p3] = paths[i];
    // Glow luar
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(46, 196, 182, 0.28)' : 'rgba(155, 93, 229, 0.30)';
    ctx.lineWidth = unit * 0.028;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    ctx.stroke();

    // Garis inti akar
    ctx.strokeStyle = i % 2 === 0 ? '#5EEAD4' : '#E879F9';
    ctx.lineWidth = unit * 0.009;
    ctx.setLineDash([width * drawProg * 1.4, width * 2]);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pulsa cahaya nutrisi berjalan sepanjang jaringan!
    for (let k = 0; k < 2; k++) {
      const u = ((t * (0.42 + i * 0.05) + k * 0.5 + i * 0.17) % 1);
      const pt = bezierPt(p0, p1, p2, p3, u);
      const glow = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, unit * 0.042);
      glow.addColorStop(0, '#FFFFFF');
      glow.addColorStop(0.35, i % 2 === 0 ? '#2EC4B6' : '#FFB347');
      glow.addColorStop(1, 'rgba(46,196,182,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, unit * 0.042, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Simpul jamur pusat berkilau
  const pulse = 1 + Math.sin(t * 5) * 0.12;
  const hx = width * 0.5, hy = height * 0.62;
  ctx.fillStyle = 'rgba(255, 179, 71, 0.25)';
  ctx.beginPath();
  ctx.arc(hx, hy, unit * 0.075 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFE066';
  ctx.beginPath();
  ctx.arc(hx, hy, unit * 0.025, 0, Math.PI * 2);
  ctx.fill();

  // Jamur mungil di permukaan tanah
  const mushX = [0.36, 0.44, 0.58, 0.64];
  for (let i = 0; i < mushX.length; i++) {
    const mx = width * mushX[i];
    const my = surfaceY - unit * 0.015;
    const ms = unit * (0.025 + (i % 2) * 0.01) * easeOutExpo(seg(t, 0.3 + i * 0.2, 1.0 + i * 0.2));
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(mx - ms * 0.28, my - ms * 0.9, ms * 0.56, ms * 0.95);
    ctx.fillStyle = i % 2 === 0 ? '#FF6B6B' : '#9B5DE5';
    ctx.beginPath();
    ctx.arc(mx, my - ms * 0.85, ms * 0.85, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Batu-batu kecil datar sebagai detail geologi
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  const rocks = [[0.14,0.44,0.032],[0.38,0.52,0.022],[0.86,0.68,0.038],[0.18,0.74,0.028],[0.68,0.84,0.025]];
  for (let i = 0; i < rocks.length; i++) {
    const [rx, ry, rr] = rocks[i];
    ctx.beginPath();
    ctx.ellipse(width * rx, height * ry, unit * rr, unit * rr * 0.62, 0.2 * i, 0, Math.PI * 2);
    ctx.fill();
  }
}`,
      },
      {
        id: 'kf-scene-3',
        title: 'Siklus Awan & Hujan',
        summary: 'Lembah pegunungan & sungai pirus dengan uap air naik membentuk awan hujan serta riak air.',
        startTime: 11,
        endTime: 16,
        mode: 'canvas2d',
        status: 'ready',
        narration: 'Uap air naik berkumpul menjadi awan, lalu turun kembali sebagai hujan yang menghidupkan lembah.',
        layers: [
          {
            id: 'kf3-tag',
            type: 'text',
            name: 'Label Babak 3',
            visible: true,
            x: 0.28,
            y: 0.16,
            startTime: 0.2,
            endTime: 4.8,
            opacity: 1,
            rotation: 0,
            animation: 'pop',
            text: 'BABAK 03 · SIKLUS AIR',
            fontSize: 3.0,
            fontWeight: 700,
            fontFamily: 'mono',
            textStyle: 'pill',
            color: '#FFFFFF',
            accentColor: '#4EA8DE',
            bgColor: 'rgba(10, 26, 48, 0.8)',
            borderColor: '#4EA8DE',
            align: 'center',
          },
          {
            id: 'kf3-title',
            type: 'text',
            name: 'Judul Penutup',
            visible: true,
            x: 0.5,
            y: 0.8,
            startTime: 0.3,
            endTime: 4.9,
            opacity: 1,
            rotation: 0,
            animation: 'slide-up',
            text: 'Lingkaran Tanpa Akhir',
            subtext: 'Semua makhluk menjaga keseimbangan bumi',
            fontSize: 7.4,
            fontWeight: 700,
            fontFamily: 'display',
            textStyle: 'underline',
            color: '#FFFFFF',
            accentColor: '#FFB347',
            bgColor: 'transparent',
            borderColor: '',
            align: 'center',
          },
        ],
        code: `const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));

function drawRainCloud(ctx, x, y, s, darkness) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = darkness;
  ctx.beginPath();
  ctx.roundRect(-s, -s * 0.22, s * 2, s * 0.5, s * 0.25);
  ctx.arc(-s * 0.42, -s * 0.22, s * 0.38, 0, Math.PI * 2);
  ctx.arc(s * 0.08, -s * 0.36, s * 0.48, 0, Math.PI * 2);
  ctx.arc(s * 0.56, -s * 0.16, s * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function renderFrame(ctx, t, duration, width, height) {
  const unit = Math.min(width, height);
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#1B3A5C');
  sky.addColorStop(0.52, '#3B7EA1');
  sky.addColorStop(1, '#2EC4B6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Pegunungan berlapis geometris
  ctx.fillStyle = '#26547C';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.62);
  ctx.lineTo(width * 0.26, height * 0.36);
  ctx.lineTo(width * 0.52, height * 0.66);
  ctx.lineTo(width * 0.78, height * 0.42);
  ctx.lineTo(width, height * 0.64);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Pita sungai pirus mengalir di bawah
  ctx.fillStyle = '#06D6A0';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.72);
  ctx.bezierCurveTo(width * 0.32, height * 0.64, width * 0.66, height * 0.8, width, height * 0.68);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#118AB2';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.78);
  ctx.bezierCurveTo(width * 0.35, height * 0.72, width * 0.68, height * 0.86, width, height * 0.74);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // Gelombang uap air naik dari kanan
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = Math.max(2, unit * 0.008);
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const sx = width * (0.64 + i * 0.07);
    const rise = ((t * 0.35 + i * 0.25) % 1);
    const sy = height * (0.76 - rise * 0.44);
    ctx.globalAlpha = Math.sin(rise * Math.PI) * 0.65;
    ctx.beginPath();
    ctx.moveTo(sx, sy + unit * 0.08);
    ctx.bezierCurveTo(sx - unit * 0.025, sy + unit * 0.04, sx + unit * 0.025, sy, sx, sy - unit * 0.04);
    ctx.stroke();
  }
  ctx.restore();

  // Awan hujan bergerak di atas
  const cx = width * 0.34 + Math.sin(t * 0.6) * width * 0.04;
  drawRainCloud(ctx, cx, height * 0.26, unit * 0.16, '#E2E8F0');
  drawRainCloud(ctx, width * 0.7 + Math.cos(t * 0.5) * width * 0.03, height * 0.22, unit * 0.12, '#CBD5E1');

  // Rintik hujan miring & riak air
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.lineWidth = Math.max(1.5, unit * 0.005);
  for (let i = 0; i < 24; i++) {
    const p = ((t * 1.4 + i * 0.13) % 1);
    const rx = cx + ((i % 8) - 3.5) * unit * 0.042 - p * unit * 0.05;
    const ry = height * 0.3 + p * height * 0.49;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - unit * 0.012, ry + unit * 0.038);
    ctx.stroke();
  }

  for (let i = 0; i < 5; i++) {
    const rp = ((t * 0.8 + i * 0.2) % 1);
    const wx = cx + (i - 2) * unit * 0.07;
    const wy = height * (0.81 + (i % 2) * 0.04);
    ctx.strokeStyle = 'rgba(255,255,255,' + ((1 - rp) * 0.55) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(wx, wy, unit * (0.015 + rp * 0.06), unit * (0.006 + rp * 0.02), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Bunga tumbuh di tepi sungai dengan pop lembut
  const grow = easeOutExpo(seg(t, 0.4, 2.2));
  const fx = [0.12, 0.18, 0.82, 0.88];
  for (let i = 0; i < fx.length; i++) {
    const x = width * fx[i];
    const y = height * (0.74 + (i % 2) * 0.03);
    ctx.fillStyle = i % 2 === 0 ? '#FFB347' : '#FF6B6B';
    ctx.beginPath();
    ctx.arc(x, y - unit * 0.04 * grow, unit * 0.022 * grow, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.arc(x, y - unit * 0.04 * grow, unit * 0.008 * grow, 0, Math.PI * 2);
    ctx.fill();
  }
}`,
      },
    ],
    code: '',
  },
  {
    id: 'cinema-twilight-train',
    title: 'Kereta Senja (Film)',
    category: 'Film Sinematik',
    mode: 'canvas2d',
    style: 'sinematik',
    aspect: '21:9',
    duration: 18,
    accentColor: '#E59866',
    musicPreset: 'cinematic',
    description: 'Film pendek anamorphic 21:9 tiga shot sinematik: kereta melintas jembatan senja, jendela kereta berhujan bokeh, dan mercusuar menyapu laut malam.',
    narrationSuggestion: 'Senja selalu membawa pulang kenangan yang lama tertidur. Di balik jendela kereta berhujan, cahaya kota berlalu pelan menuju laut malam tempat mercusuar terus menjaga arah pulang.',
    layers: [],
    scenes: [
      {
        id: 'ct-scene-1',
        title: 'Establishing: Jembatan Senja',
        summary: 'Shot wide bioskop 21:9 pegunungan berlapis dengan kereta berlampu hangat melintasi jembatan viaduct.',
        startTime: 0,
        endTime: 6,
        mode: 'canvas2d',
        status: 'ready',
        narration: 'Senja selalu membawa pulang kenangan yang lama tertidur di balik pegunungan.',
        layers: [
          {
            id: 'ct1-title',
            type: 'text',
            name: 'Judul Film',
            visible: true,
            x: 0.5,
            y: 0.42,
            startTime: 0.6,
            endTime: 5.5,
            opacity: 1,
            rotation: 0,
            animation: 'fade',
            text: 'KERETA SENJA',
            subtext: 'SEBUAH FILM PENDEK',
            fontSize: 8.8,
            fontWeight: 600,
            fontFamily: 'serif',
            textStyle: 'shadow',
            color: '#F8FAFC',
            accentColor: '#E59866',
            bgColor: 'transparent',
            borderColor: '',
            align: 'center',
          },
        ],
        code: `const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, p) => a + (b - a) * p;
const easeInOutQuart = (x) => (x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2);

function renderFrame(ctx, t, duration, width, height) {
  const unit = Math.min(width, height);
  const p = easeInOutQuart(seg(t, 0, duration));
  const zoom = lerp(1.0, 1.09, p);
  const pan = lerp(-width * 0.02, width * 0.02, p);

  ctx.save();
  ctx.translate(width * 0.5 + pan, height * 0.5);
  ctx.scale(zoom, zoom);
  ctx.translate(-width * 0.5, -height * 0.5);

  // Langit teal-orange sinematik anamorphic
  const sky = ctx.createLinearGradient(0, -height * 0.2, 0, height * 1.1);
  sky.addColorStop(0, '#0C1824');
  sky.addColorStop(0.38, '#1B3A4B');
  sky.addColorStop(0.68, '#7A4E48');
  sky.addColorStop(0.86, '#E59866');
  sky.addColorStop(1, '#F6C992');
  ctx.fillStyle = sky;
  ctx.fillRect(-width * 0.25, -height * 0.25, width * 1.5, height * 1.5);

  // Matahari tenggelam lembut + flare horizontal anamorphic
  const sx = width * 0.64, sy = height * 0.58;
  const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, unit * 0.65);
  sg.addColorStop(0, 'rgba(255, 240, 210, 0.95)');
  sg.addColorStop(0.25, 'rgba(229, 152, 102, 0.45)');
  sg.addColorStop(1, 'rgba(229, 152, 102, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(-width * 0.2, -height * 0.2, width * 1.4, height * 1.4);

  // Garis anamorphic lens flare tipis
  const flare = ctx.createLinearGradient(0, sy, width, sy);
  flare.addColorStop(0, 'rgba(130, 200, 255, 0)');
  flare.addColorStop(0.64, 'rgba(255, 214, 170, 0.34)');
  flare.addColorStop(1, 'rgba(130, 200, 255, 0)');
  ctx.fillStyle = flare;
  ctx.fillRect(-width * 0.2, sy - unit * 0.008, width * 1.4, unit * 0.016);

  // Pegunungan berlapis kabut
  const ridges = [
    { col: '#2C3F4E', base: 0.62, amp: 0.12, seed: 0 },
    { col: '#1C2C38', base: 0.70, amp: 0.11, seed: 2 },
    { col: '#0E1922', base: 0.80, amp: 0.08, seed: 4 },
  ];
  for (let r = 0; r < ridges.length; r++) {
    const rd = ridges[r];
    ctx.fillStyle = rd.col;
    ctx.beginPath();
    ctx.moveTo(-width * 0.25, height * 1.25);
    for (let x = -width * 0.25; x <= width * 1.25; x += width * 0.08) {
      const y = height * rd.base - Math.abs(Math.sin(x * 0.0045 + rd.seed)) * height * rd.amp - Math.cos(x * 0.011 + r) * height * 0.03;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width * 1.25, height * 1.25);
    ctx.closePath();
    ctx.fill();
  }

  // Jembatan viaduct lengkung batu
  const bridgeY = height * 0.69;
  ctx.fillStyle = '#0B1218';
  ctx.fillRect(-width * 0.25, bridgeY, width * 1.5, unit * 0.045);
  const archW = width * 0.09;
  for (let x = -width * 0.2; x < width * 1.25; x += archW) {
    ctx.fillRect(x, bridgeY, archW * 0.22, height * 0.45);
    ctx.beginPath();
    ctx.moveTo(x + archW * 0.22, bridgeY + unit * 0.04);
    ctx.lineTo(x + archW * 0.22, bridgeY + unit * 0.13);
    ctx.arc(x + archW * 0.61, bridgeY + unit * 0.13, archW * 0.39, Math.PI, 0, false);
    ctx.lineTo(x + archW, bridgeY + unit * 0.04);
    ctx.closePath();
    ctx.fill();
  }

  // Kereta api bergerak dengan jendela kuning hangat & uap putih
  const trainX = lerp(-width * 0.15, width * 0.92, seg(t, 0, duration));
  const trainY = bridgeY - unit * 0.042;
  const carW = unit * 0.16;
  const carH = unit * 0.046;

  // Asap uap tertinggal
  for (let i = 0; i < 10; i++) {
    const px = trainX + carW * 0.85 - i * unit * 0.055;
    const py = trainY - unit * 0.025 - i * unit * 0.013 + Math.sin(t * 2 + i) * unit * 0.008;
    ctx.fillStyle = 'rgba(244, 224, 206, ' + (0.28 * (1 - i / 10)) + ')';
    ctx.beginPath();
    ctx.arc(px, py, unit * (0.016 + i * 0.008), 0, Math.PI * 2);
    ctx.fill();
  }

  for (let c = 0; c < 4; c++) {
    const cx = trainX - c * (carW + unit * 0.012);
    ctx.fillStyle = '#090D12';
    ctx.fillRect(cx, trainY, carW, carH);
    // Jendela bercahaya tungsten
    ctx.fillStyle = '#FFD166';
    for (let w = 0; w < 4; w++) {
      ctx.fillRect(cx + carW * (0.12 + w * 0.21), trainY + carH * 0.28, carW * 0.13, carH * 0.34);
    }
  }
  // Lampu depan kereta menembus kabut
  const beamX = trainX + carW;
  const beam = ctx.createLinearGradient(beamX, trainY + carH * 0.5, beamX + width * 0.2, trainY + carH * 0.5);
  beam.addColorStop(0, 'rgba(255, 228, 160, 0.55)');
  beam.addColorStop(1, 'rgba(255, 228, 160, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(beamX, trainY + carH * 0.4);
  ctx.lineTo(beamX + width * 0.2, trainY - unit * 0.04);
  ctx.lineTo(beamX + width * 0.2, trainY + carH + unit * 0.05);
  ctx.lineTo(beamX, trainY + carH * 0.7);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // Letterbox bioskop & vignette tipis
  const bar = height * 0.075;
  ctx.fillStyle = '#05070A';
  ctx.fillRect(0, 0, width, bar);
  ctx.fillRect(0, height - bar, width, bar);
  const vig = ctx.createRadialGradient(width * 0.5, height * 0.5, unit * 0.35, width * 0.5, height * 0.5, Math.max(width, height) * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
}`,
      },
      {
        id: 'ct-scene-2',
        title: 'Close-Up: Jendela Hujan',
        summary: 'Dari dalam gerbong hangat melihat cahaya bokeh kota malam melewati kaca basah berhujan.',
        startTime: 6,
        endTime: 12,
        mode: 'canvas2d',
        status: 'ready',
        narration: 'Di balik jendela berhujan, lampu kota berlalu pelan seperti potongan ingatan.',
        layers: [
          {
            id: 'ct2-cap',
            type: 'text',
            name: 'Lower Third Film',
            visible: true,
            x: 0.34,
            y: 0.78,
            startTime: 0.5,
            endTime: 5.5,
            opacity: 1,
            rotation: 0,
            animation: 'slide-left',
            text: 'Menuju Pantai Selatan',
            subtext: 'Gerbong 04 · 18:42 WIB',
            fontSize: 5.4,
            fontWeight: 600,
            fontFamily: 'serif',
            textStyle: 'editorial',
            color: '#F8FAFC',
            accentColor: '#E59866',
            bgColor: 'transparent',
            borderColor: '',
            align: 'left',
          },
        ],
        code: `function renderFrame(ctx, t, duration, width, height) {
  const unit = Math.min(width, height);
  const swayY = Math.sin(t * 2.1) * unit * 0.008;

  // Latar kota malam di luar jendela
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#07111C');
  bg.addColorStop(0.55, '#13283B');
  bg.addColorStop(1, '#26394A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Bokeh lampu kota bergerak cepat parallax
  for (let i = 0; i < 24; i++) {
    const speed = 0.08 + (i % 4) * 0.045;
    const x = (((i * 0.17) - t * speed) % 1.2 + 1.2) % 1.2 * width - width * 0.1;
    const y = height * (0.28 + ((i * 0.29) % 0.5)) + swayY;
    const r = unit * (0.04 + (i % 5) * 0.022);
    const col = i % 3 === 0 ? '255,190,110' : i % 3 === 1 ? '100,200,255' : '255,120,100';
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, 'rgba(' + col + ', 0.48)');
    g.addColorStop(0.65, 'rgba(' + col + ', 0.16)');
    g.addColorStop(1, 'rgba(' + col + ', 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bingkai kaca jendela kereta hangat
  const frameT = width * 0.065;
  ctx.fillStyle = '#14110F';
  ctx.fillRect(0, 0, frameT, height);
  ctx.fillRect(width - frameT, 0, frameT, height);
  ctx.fillRect(0, 0, width, height * 0.11);
  ctx.fillRect(0, height * 0.89, width, height * 0.12);
  // Lis tungsten hangat di tepi bingkai
  ctx.strokeStyle = 'rgba(229, 152, 102, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(frameT, height * 0.11, width - frameT * 2, height * 0.78);

  // Tetes air hujan meluncur di kaca
  ctx.save();
  for (let i = 0; i < 40; i++) {
    const x = frameT + ((i * 0.137) % 1) * (width - frameT * 2);
    const dropP = ((t * (0.45 + (i % 4) * 0.15) + i * 0.21) % 1);
    const y = height * 0.11 + dropP * height * 0.78;
    ctx.strokeStyle = 'rgba(220, 240, 255, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + unit * 0.014, y + unit * 0.045);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 245, 225, 0.55)';
    ctx.beginPath();
    ctx.arc(x, y, unit * 0.0055, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Pantulan hangat interior
  const glow = ctx.createLinearGradient(0, 0, width * 0.4, height);
  glow.addColorStop(0, 'rgba(255, 195, 120, 0.12)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Letterbox tipis
  const bar = height * 0.075;
  ctx.fillStyle = '#05070A';
  ctx.fillRect(0, 0, width, bar);
  ctx.fillRect(0, height - bar, width, bar);
}`,
      },
      {
        id: 'ct-scene-3',
        title: 'Klimaks: Mercusuar Malam',
        summary: 'Tebing laut malam dengan mercusuar memutar berkas cahaya menembus kabut dan riak pantulan.',
        startTime: 12,
        endTime: 18,
        mode: 'canvas2d',
        status: 'ready',
        narration: 'Hingga akhirnya, di ujung malam, sebuah mercusuar terus menyalakan arah pulang.',
        layers: [
          {
            id: 'ct3-end',
            type: 'text',
            name: 'Kartu Akhir Film',
            visible: true,
            x: 0.34,
            y: 0.42,
            startTime: 0.9,
            endTime: 5.6,
            opacity: 1,
            rotation: 0,
            animation: 'fade',
            text: 'Sampai Jumpa',
            subtext: 'Akhir perjalanan · Gerak Studio Cinema',
            fontSize: 7.4,
            fontWeight: 600,
            fontFamily: 'serif',
            textStyle: 'shadow',
            color: '#F8FAFC',
            accentColor: '#E59866',
            bgColor: 'transparent',
            borderColor: '',
            align: 'left',
          },
        ],
        code: `function renderFrame(ctx, t, duration, width, height) {
  const unit = Math.min(width, height);
  const horizonY = height * 0.66;

  // Langit malam biru dalam + hangat tipis di horizon
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, '#050B14');
  sky.addColorStop(0.65, '#0E2438');
  sky.addColorStop(1, '#3D5A6C');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizonY + 2);

  // Laut malam berkilau
  const sea = ctx.createLinearGradient(0, horizonY, 0, height);
  sea.addColorStop(0, '#102536');
  sea.addColorStop(1, '#040910');
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  // Riak pantulan cahaya hangat di permukaan air
  for (let i = 0; i < 20; i++) {
    const p = i / 20;
    const ry = horizonY + p * (height - horizonY);
    const rw = unit * (0.04 + p * 0.25);
    const rx = width * 0.72 + Math.sin(t * 2 + i) * unit * 0.04;
    ctx.fillStyle = 'rgba(255, 209, 130, ' + (0.28 * (1 - p * 0.6)) + ')';
    ctx.fillRect(rx - rw * 0.5, ry, rw, 2 + p * 2);
  }

  // Tebing & siluet mercusuar di kanan
  const lx = width * 0.72;
  const ly = height * 0.34;
  ctx.fillStyle = '#070C12';
  ctx.beginPath();
  ctx.moveTo(width * 0.58, height);
  ctx.lineTo(width * 0.63, horizonY - unit * 0.06);
  ctx.lineTo(width * 0.85, horizonY - unit * 0.04);
  ctx.lineTo(width, horizonY + unit * 0.02);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Menara mercusuar
  ctx.fillStyle = '#0C141D';
  ctx.beginPath();
  ctx.moveTo(lx - unit * 0.048, horizonY - unit * 0.03);
  ctx.lineTo(lx - unit * 0.028, ly);
  ctx.lineTo(lx + unit * 0.028, ly);
  ctx.lineTo(lx + unit * 0.048, horizonY - unit * 0.03);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#E59866';
  ctx.fillRect(lx - unit * 0.03, ly - unit * 0.02, unit * 0.06, unit * 0.02);

  // Berkas cahaya volumetrik mercusuar berputar menyapu kiri-kanan
  const sweep = Math.sin(t * 0.85) * 0.55;
  ctx.save();
  ctx.translate(lx, ly - unit * 0.01);
  ctx.rotate(Math.PI + sweep * 0.25);
  const b1 = ctx.createLinearGradient(0, 0, width * 0.85, 0);
  b1.addColorStop(0, 'rgba(255, 232, 168, 0.72)');
  b1.addColorStop(0.5, 'rgba(255, 210, 140, 0.18)');
  b1.addColorStop(1, 'rgba(255, 210, 140, 0)');
  ctx.fillStyle = b1;
  ctx.beginPath();
  ctx.moveTo(0, -unit * 0.012);
  ctx.lineTo(width * 0.85, -unit * 0.18);
  ctx.lineTo(width * 0.85, unit * 0.18);
  ctx.lineTo(0, unit * 0.012);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Lampu lentera menyala
  const lg = ctx.createRadialGradient(lx, ly - unit * 0.01, 2, lx, ly - unit * 0.01, unit * 0.12);
  lg.addColorStop(0, '#FFF6D6');
  lg.addColorStop(0.35, 'rgba(255, 198, 112, 0.55)');
  lg.addColorStop(1, 'rgba(255, 198, 112, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(lx, ly - unit * 0.01, unit * 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Kabut melintas lambat
  for (let i = 0; i < 4; i++) {
    const fx = (((i * 0.34 + t * 0.03) % 1.4) - 0.2) * width;
    ctx.fillStyle = 'rgba(180, 210, 230, 0.06)';
    ctx.beginPath();
    ctx.ellipse(fx, horizonY + unit * (i % 2 ? 0.01 : -0.02), width * 0.24, unit * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Letterbox bioskop + fade-out film akhir
  const bar = height * 0.075;
  ctx.fillStyle = '#05070A';
  ctx.fillRect(0, 0, width, bar);
  ctx.fillRect(0, height - bar, width, bar);

  if (t > duration - 1.1) {
    const f = Math.min(1, (t - (duration - 1.1)) / 1.1);
    ctx.fillStyle = 'rgba(5, 7, 10, ' + f + ')';
    ctx.fillRect(0, 0, width, height);
  }
}`,
      },
    ],
    code: '',
  },
  {
    id: 'science-black-hole',
    title: 'Lubang Hitam Kosmos',
    category: 'Ilustrasi Sains',
    mode: 'canvas2d',
    style: 'kacaurus',
    aspect: '16:9',
    duration: 18,
    accentColor: '#FF7B54',
    musicPreset: 'cinematic',
    description: 'Animasi ilustrasi sains flat-vector dengan planet bercincin, roket, dan cakram akresi lubang hitam — seluruh teks & kartu terpisah di tab Layer agar bisa diedit langsung.',
    narrationSuggestion: 'Bagaimana jadinya jika sebuah bintang raksasa runtuh menjadi satu titik kecil? Selamat datang di lubang hitam — tempat gravitasi begitu kuat hingga cahaya pun tak bisa melarikan diri.',
    layers: [
      {
        id: 'title-1',
        type: 'text',
        name: 'Judul Pembuka',
        visible: true,
        x: 0.5,
        y: 0.42,
        startTime: 0.2,
        endTime: 5.8,
        opacity: 1,
        rotation: 0,
        animation: 'slide-up',
        text: 'Lubang Hitam',
        subtext: 'Benda Paling Ekstrem di Alam Semesta',
        fontSize: 9.5,
        fontWeight: 700,
        color: '#FFFFFF',
        bgColor: 'transparent',
        borderColor: '',
        align: 'center',
      },
      {
        id: 'cap-1',
        type: 'text',
        name: 'Caption Babak 1',
        visible: true,
        x: 0.5,
        y: 0.85,
        startTime: 0.5,
        endTime: 6.0,
        opacity: 1,
        rotation: 0,
        animation: 'fade',
        text: 'Babak 1 · Awal Runtuhnya Bintang',
        subtext: 'Saat bahan bakar habis, gravitasi menang mutlak',
        fontSize: 4.0,
        fontWeight: 700,
        color: '#FFFFFF',
        bgColor: 'rgba(8, 12, 32, 0.78)',
        borderColor: '#FF7B54',
        align: 'center',
      },
      {
        id: 'cap-2',
        type: 'text',
        name: 'Caption Babak 2',
        visible: true,
        x: 0.5,
        y: 0.85,
        startTime: 6.1,
        endTime: 12.2,
        opacity: 1,
        rotation: 0,
        animation: 'slide-up',
        text: 'Babak 2 · Cakrawala Peristiwa',
        subtext: 'Melewati batas ini, cahaya pun tidak bisa kembali',
        fontSize: 4.0,
        fontWeight: 700,
        color: '#FFFFFF',
        bgColor: 'rgba(8, 12, 32, 0.78)',
        borderColor: '#FFB347',
        align: 'center',
      },
      {
        id: 'fact-1',
        type: 'text',
        name: 'Kartu Fakta 1',
        visible: true,
        x: 0.24,
        y: 0.48,
        startTime: 12.3,
        endTime: 18,
        opacity: 1,
        rotation: 0,
        animation: 'pop',
        text: 'Gravitasi',
        subtext: 'Tak Terbatas',
        fontSize: 4.2,
        fontWeight: 700,
        color: '#FF7B54',
        bgColor: 'rgba(20, 24, 54, 0.9)',
        borderColor: '#FF7B54',
        align: 'center',
      },
      {
        id: 'fact-2',
        type: 'text',
        name: 'Kartu Fakta 2',
        visible: true,
        x: 0.5,
        y: 0.48,
        startTime: 12.6,
        endTime: 18,
        opacity: 1,
        rotation: 0,
        animation: 'pop',
        text: 'Waktu',
        subtext: 'Melambat',
        fontSize: 4.2,
        fontWeight: 700,
        color: '#2EC4B6',
        bgColor: 'rgba(20, 24, 54, 0.9)',
        borderColor: '#2EC4B6',
        align: 'center',
      },
      {
        id: 'fact-3',
        type: 'text',
        name: 'Kartu Fakta 3',
        visible: true,
        x: 0.76,
        y: 0.48,
        startTime: 12.9,
        endTime: 18,
        opacity: 1,
        rotation: 0,
        animation: 'pop',
        text: 'Cahaya',
        subtext: 'Terperangkap',
        fontSize: 4.2,
        fontWeight: 700,
        color: '#9B5DE5',
        bgColor: 'rgba(20, 24, 54, 0.9)',
        borderColor: '#9B5DE5',
        align: 'center',
      },
      {
        id: 'cap-3',
        type: 'text',
        name: 'Penutup',
        visible: true,
        x: 0.5,
        y: 0.85,
        startTime: 12.4,
        endTime: 18,
        opacity: 1,
        rotation: 0,
        animation: 'fade',
        text: 'Alam Semesta Penuh Misteri',
        subtext: 'Klik teks mana saja di layar untuk mengeditnya langsung',
        fontSize: 4.0,
        fontWeight: 700,
        color: '#FFFFFF',
        bgColor: 'rgba(8, 12, 32, 0.78)',
        borderColor: '#2EC4B6',
        align: 'center',
      },
    ],
    code: `// Visual latar ilustrasi kosmos — seluruh teks & gambar dikelola di tab Layer agar bisa diedit langsung!
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
const easeOutBack = (x) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const easeInOutQuart = (x) => (x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2);

const STARS = Array.from({ length: 120 }, (_, i) => {
  const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
  const s3 = Math.sin(i * 419.2 + 71.9) * 43758.5453;
  return {
    x: s1 - Math.floor(s1),
    y: s2 - Math.floor(s2),
    r: 0.8 + (s3 - Math.floor(s3)) * 2.5,
    phase: i * 0.7,
    tint: i % 7 === 0 ? '#FFB347' : i % 5 === 0 ? '#67E8F9' : '#F8FAFC',
  };
});

function drawPlanet(ctx, x, y, r, bodyColors, ringColor, tilt, t) {
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, 0, r * 0.75, 0, 0, r * 1.7);
  glow.addColorStop(0, ringColor ? 'rgba(46,196,182,0.34)' : 'rgba(255,123,84,0.32)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2);
  ctx.fill();

  if (ringColor) {
    ctx.save();
    ctx.rotate(tilt);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.78, r * 0.44, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = r * 0.22;
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  const bodyGrad = ctx.createLinearGradient(-r, -r, r, r);
  bodyGrad.addColorStop(0, bodyColors[0]);
  bodyGrad.addColorStop(0.55, bodyColors[1]);
  bodyGrad.addColorStop(1, bodyColors[2]);
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(-r, -r, r * 2, r * 2);

  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  const drift = Math.sin(t * 0.8) * r * 0.14;
  [-0.45, -0.05, 0.38].forEach((row, idx) => {
    ctx.beginPath();
    ctx.roundRect(-r * 0.9 + drift * (idx % 2 === 0 ? 1 : -1), row * r, r * 1.35, r * 0.16, r * 0.08);
    ctx.fill();
  });

  ctx.fillStyle = 'rgba(9, 12, 34, 0.32)';
  ctx.beginPath();
  ctx.arc(r * 0.45, r * 0.38, r * 1.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (ringColor) {
    ctx.save();
    ctx.rotate(tilt);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.78, r * 0.44, 0, 0, Math.PI);
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = r * 0.22;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawRocket(ctx, x, y, scale, angle, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  const flameLen = 30 + Math.sin(t * 28) * 10;
  const flameGrad = ctx.createLinearGradient(0, 26, 0, 26 + flameLen);
  flameGrad.addColorStop(0, '#FFF3B0');
  flameGrad.addColorStop(0.45, '#FF9F1C');
  flameGrad.addColorStop(1, 'rgba(255, 77, 109, 0)');
  ctx.fillStyle = flameGrad;
  ctx.beginPath();
  ctx.moveTo(-10, 26);
  ctx.quadraticCurveTo(0, 26 + flameLen * 1.35, 10, 26);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FF595E';
  ctx.beginPath();
  ctx.moveTo(-14, 12); ctx.lineTo(-27, 29); ctx.lineTo(-10, 25); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, 12); ctx.lineTo(27, 29); ctx.lineTo(10, 25); ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.quadraticCurveTo(18, -10, 15, 26);
  ctx.lineTo(-15, 26);
  ctx.quadraticCurveTo(-18, -10, 0, -36);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FF7B54';
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.quadraticCurveTo(10, -24, 11, -14);
  ctx.lineTo(-11, -14);
  ctx.quadraticCurveTo(-10, -24, 0, -36);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#1E293B';
  ctx.beginPath(); ctx.arc(0, -1, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath(); ctx.arc(0, -1, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.arc(-2, -3, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function renderFrame(ctx, t, duration, width, height) {
  const unit = Math.min(width, height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const p = clamp01(t / duration);

  const bg = ctx.createRadialGradient(cx, cy * 0.78, unit * 0.05, cx, cy, Math.max(width, height) * 0.85);
  bg.addColorStop(0, '#22245C');
  bg.addColorStop(0.45, '#13163B');
  bg.addColorStop(1, '#080A1C');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const neb1 = ctx.createRadialGradient(width * 0.22, height * 0.28, 0, width * 0.22, height * 0.28, unit * 0.6);
  neb1.addColorStop(0, 'rgba(155, 93, 229, 0.25)');
  neb1.addColorStop(1, 'rgba(155, 93, 229, 0)');
  ctx.fillStyle = neb1;
  ctx.fillRect(0, 0, width, height);

  const neb2 = ctx.createRadialGradient(width * 0.78, height * 0.68, 0, width * 0.78, height * 0.68, unit * 0.55);
  neb2.addColorStop(0, 'rgba(46, 196, 182, 0.2)');
  neb2.addColorStop(1, 'rgba(46, 196, 182, 0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, width, height);

  STARS.forEach((st, idx) => {
    const px = (((st.x - p * (0.04 + (idx % 3) * 0.03)) % 1) + 1) % 1 * width;
    const py = st.y * height;
    const alpha = 0.35 + 0.45 * Math.abs(Math.sin(t * 1.4 + st.phase));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = st.tint;
    ctx.beginPath();
    ctx.arc(px, py, st.r * (unit / 720), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  // Babak 1: Planet-planet pembuka
  if (p < 0.38) {
    const s1In = easeOutBack(clamp01(p / 0.14));
    const s1Out = 1 - easeInOutQuart(seg(p, 0.28, 0.38));

    ctx.save();
    ctx.globalAlpha = 0.2 * s1Out;
    ctx.strokeStyle = '#9B5DE5';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 12]);
    ctx.beginPath();
    ctx.arc(cx, cy * 0.88, unit * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawPlanet(
      ctx,
      cx - width * 0.24 * (1 - seg(p, 0, 0.35) * 0.2),
      cy * 0.82,
      unit * 0.16 * s1In * (0.85 + s1Out * 0.15),
      ['#FFD166', '#FF7B54', '#C1121F'],
      null,
      0,
      t,
    );
    drawPlanet(
      ctx,
      cx + width * 0.27,
      cy * 0.72 + Math.sin(t * 1.2) * 14,
      unit * 0.095 * s1In * s1Out,
      ['#80ED99', '#2EC4B6', '#1D3557'],
      'rgba(103, 232, 249, 0.75)',
      -0.28,
      t,
    );
  }

  // Babak 2: Lubang hitam & roket mengorbit
  if (p >= 0.27 && p < 0.74) {
    const enter = easeOutCubic(seg(p, 0.27, 0.37));
    const exit = 1 - easeInOutQuart(seg(p, 0.65, 0.74));
    const vis = enter * exit;
    const collapse = easeInOutQuart(seg(p, 0.32, 0.56));
    const bhRadius = unit * (0.14 + Math.sin(t * 2.4) * 0.006) * (0.4 + enter * 0.6);

    ctx.save();
    ctx.translate(cx, cy * 0.85);
    ctx.globalAlpha = vis;

    const halo = ctx.createRadialGradient(0, 0, bhRadius * 0.9, 0, 0, bhRadius * 3.1);
    halo.addColorStop(0, 'rgba(255, 179, 71, 0.82)');
    halo.addColorStop(0.28, 'rgba(255, 107, 107, 0.44)');
    halo.addColorStop(0.62, 'rgba(155, 93, 229, 0.16)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, bhRadius * 3.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(-0.22);
    const ringGrad = ctx.createLinearGradient(-bhRadius * 2.8, 0, bhRadius * 2.8, 0);
    ringGrad.addColorStop(0, '#FF595E');
    ringGrad.addColorStop(0.5, '#FFF3B0');
    ringGrad.addColorStop(1, '#FF9F1C');
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = bhRadius * 0.34;
    ctx.beginPath();
    ctx.ellipse(0, 0, bhRadius * 2.45, bhRadius * 0.55, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#03040A';
    ctx.beginPath();
    ctx.arc(0, 0, bhRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = Math.max(2.5, unit * 0.006);
    ctx.beginPath();
    ctx.arc(0, 0, bhRadius * 1.03, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(-0.22);
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = bhRadius * 0.28;
    ctx.beginPath();
    ctx.ellipse(0, 0, bhRadius * 2.45, bhRadius * 0.55, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();

    const orbitAngle = t * 1.15;
    const rx = Math.cos(orbitAngle) * unit * (0.44 - collapse * 0.14);
    const ry = Math.sin(orbitAngle) * unit * (0.21 - collapse * 0.06);
    drawRocket(ctx, rx, ry, (unit / 720) * (0.78 - collapse * 0.16), orbitAngle + Math.PI * 0.5, t);
    ctx.restore();
  }

  // Babak 3: Planet kecil mengambang di atas kartu fakta
  if (p >= 0.66) {
    const enter = easeOutCubic(seg(p, 0.66, 0.78));
    ctx.save();
    ctx.globalAlpha = enter;
    drawPlanet(ctx, cx, height * 0.2, unit * 0.085, ['#FFD166', '#FF7B54', '#9B5DE5'], 'rgba(255,209,102,0.55)', 0.15, t);
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 0, width, 4);
  const barGrad = ctx.createLinearGradient(0, 0, width, 0);
  barGrad.addColorStop(0, '#FF7B54');
  barGrad.addColorStop(0.5, '#FFD166');
  barGrad.addColorStop(1, '#2EC4B6');
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, 0, width * p, 4);
}`,
  },
  {
    id: 'kinetic-launch',
    title: 'Peluncuran Kinetic AI',
    category: 'Tipografi',
    mode: 'canvas2d',
    aspect: '16:9',
    duration: 8,
    accentColor: '#E8A838',
    musicPreset: 'cinematic',
    description: 'Intro peluncuran produk modern dengan tipografi kinetik, grid editorial, kurva pegas halus, dan counter metrik.',
    narrationSuggestion: 'Saat ide berubah menjadi gerakan. Bangun animasi tiga dimensi dan tipografi tajam dari satu baris kode, lalu ekspor langsung ke video.',
    code: `// Peluncuran Kinetic AI — Render deterministik berbasis waktu t (detik)
const easeOutExpo = (x) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
const easeInOutQuart = (x) => (x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const range = (t, start, end) => clamp01((t - start) / (end - start));

// Partikel deterministik (tanpa Math.random di dalam renderFrame)
const STARS = Array.from({ length: 42 }, (_, i) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
  const s3 = Math.sin(i * 419.2 + 73.1) * 43758.5453;
  return {
    x: s - Math.floor(s),
    y: s2 - Math.floor(s2),
    r: 0.8 + (s3 - Math.floor(s3)) * 2.2,
    speed: 0.015 + (s3 - Math.floor(s3)) * 0.03,
  };
});

function renderFrame(ctx, t, duration, width, height) {
  const unit = Math.min(width, height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const p = clamp01(t / duration);

  // Background gelap sinematik
  const bg = ctx.createRadialGradient(cx, cy * 0.85, unit * 0.04, cx, cy, Math.max(width, height) * 0.78);
  bg.addColorStop(0, '#1B1F27');
  bg.addColorStop(0.55, '#0F1217');
  bg.addColorStop(1, '#07080A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Ambient amber wash bergerak lambat
  const orbX = cx + Math.sin(t * 0.7) * width * 0.16;
  const orbY = cy + Math.cos(t * 0.5) * height * 0.1;
  const orb = ctx.createRadialGradient(orbX, orbY, 0, orbX, orbY, unit * 0.58);
  orb.addColorStop(0, 'rgba(232, 168, 56, 0.22)');
  orb.addColorStop(0.45, 'rgba(232, 168, 56, 0.06)');
  orb.addColorStop(1, 'rgba(232, 168, 56, 0)');
  ctx.fillStyle = orb;
  ctx.fillRect(0, 0, width, height);

  // Grid editorial presisi
  const gridIn = easeOutCubic(range(t, 0, 1.3));
  const gridSize = Math.round(unit * 0.095);
  ctx.save();
  ctx.strokeStyle = \`rgba(255, 255, 255, \${0.045 * gridIn})\`;
  ctx.lineWidth = 1;
  const driftX = (t * 14) % gridSize;
  for (let x = -driftX; x < width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();

  // Partikel halus melayang
  STARS.forEach((st, idx) => {
    const px = st.x * width;
    const py = ((st.y - t * st.speed) % 1 + 1) % 1 * height;
    const alpha = 0.18 + 0.22 * Math.sin(t * 2 + idx);
    ctx.fillStyle = idx % 5 === 0
      ? \`rgba(232, 168, 56, \${alpha})\`
      : \`rgba(241, 245, 249, \${alpha * 0.7})\`;
    ctx.beginPath();
    ctx.arc(px, py, st.r * (unit / 720), 0, Math.PI * 2);
    ctx.fill();
  });

  // Cincin geometris berputar
  const ringIn = easeOutExpo(range(t, 0.15, 1.5));
  const ringOut = 1 - easeInOutQuart(range(t, duration - 1.1, duration - 0.15)) * 0.35;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 0.22);
  ctx.scale(ringIn * ringOut, ringIn * ringOut);
  ctx.strokeStyle = 'rgba(232, 168, 56, 0.28)';
  ctx.lineWidth = Math.max(1.2, unit * 0.0025);
  ctx.setLineDash([unit * 0.06, unit * 0.03]);
  ctx.beginPath();
  ctx.arc(0, 0, unit * 0.36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.12)';
  ctx.beginPath();
  ctx.arc(0, 0, unit * 0.42, -Math.PI * 0.4, Math.PI * 0.65);
  ctx.stroke();
  ctx.restore();

  // Garis framing sinematik atas dan bawah
  const barP = easeOutExpo(range(t, 0.2, 1.2));
  const marginX = width * 0.075;
  const lineW = (width - marginX * 2) * barP;
  ctx.fillStyle = 'rgba(241, 245, 249, 0.18)';
  ctx.fillRect(marginX, height * 0.09, lineW, 1);
  ctx.fillRect(width - marginX - lineW, height * 0.91, lineW, 1);

  // Label editorial atas
  const kickerP = easeOutCubic(range(t, 0.35, 1.0));
  ctx.save();
  ctx.globalAlpha = kickerP;
  ctx.fillStyle = '#E8A838';
  ctx.font = \`600 \${Math.round(unit * 0.024)}px "JetBrains Mono", monospace\`;
  ctx.textAlign = 'left';
  ctx.fillText('GERAK STUDIO', marginX, height * 0.09 - unit * 0.022);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(\`00:0\${Math.min(9, Math.floor(t))}.\${String(Math.floor((t % 1) * 100)).padStart(2, '0')} / \${duration.toFixed(2)}s\`, width - marginX, height * 0.09 - unit * 0.022);
  ctx.restore();

  // Adegan 1: Judul Utama (0.2s - 4.4s)
  const scene1Out = 1 - easeInOutQuart(range(t, 3.8, 4.45));
  if (scene1Out > 0.01) {
    const lines = ['Ide Jadi', 'Gerakan Nyata.'];
    const fontSize = Math.round(unit * 0.135);
    ctx.save();
    ctx.globalAlpha = scene1Out;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((line, i) => {
      const enter = easeOutExpo(range(t, 0.35 + i * 0.16, 1.35 + i * 0.16));
      const yOffset = (1 - enter) * unit * 0.11;
      const baseY = cy - fontSize * 0.42 + i * fontSize * 1.06;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, baseY - fontSize * 0.65, width, fontSize * 1.28);
      ctx.clip();

      ctx.font = \`700 \${fontSize}px "Bricolage Grotesque", system-ui, sans-serif\`;
      ctx.fillStyle = i === 1 ? '#E8A838' : '#F8FAFC';
      ctx.fillText(line, cx, baseY + yOffset);
      ctx.restore();
    });

    const subEnter = easeOutCubic(range(t, 1.15, 1.9));
    ctx.globalAlpha = subEnter * scene1Out;
    ctx.font = \`400 \${Math.round(unit * 0.033)}px "Plus Jakarta Sans", system-ui, sans-serif\`;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText('Three.js · HTML Canvas · Suara AI · Ekspor MP4', cx, cy + unit * 0.215 + (1 - subEnter) * 16);
    ctx.restore();
  }

  // Adegan 2: Metrik & Kecepatan Render (4.15s - duration)
  const scene2In = easeOutExpo(range(t, 4.15, 5.1));
  if (scene2In > 0.01) {
    const fadeOut = 1 - easeInOutQuart(range(t, duration - 0.55, duration));
    ctx.save();
    ctx.globalAlpha = scene2In * fadeOut;
    const stats = [
      { value: Math.round(60 * easeOutExpo(range(t, 4.25, 5.8))), suffix: ' FPS', label: 'Render Halus' },
      { value: Math.round(1080 * easeOutExpo(range(t, 4.4, 6.0))), suffix: 'p', label: 'Ekspor MP4' },
      { value: 0, suffix: ' Rp', label: 'Biaya Langganan' },
    ];
    const colW = Math.min(width * 0.27, unit * 0.44);
    const startX = cx - colW;

    ctx.textAlign = 'center';
    ctx.font = \`600 \${Math.round(unit * 0.03)}px "Plus Jakarta Sans", system-ui, sans-serif\`;
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('Didesain untuk Kreator & Developer', cx, cy - unit * 0.19);

    stats.forEach((st, i) => {
      const cardIn = easeOutExpo(range(t, 4.3 + i * 0.14, 5.2 + i * 0.14));
      const x = startX + i * colW;
      const y = cy + (1 - cardIn) * 32;

      ctx.font = \`700 \${Math.round(unit * 0.11)}px "Bricolage Grotesque", system-ui, sans-serif\`;
      ctx.fillStyle = i === 0 ? '#E8A838' : '#F8FAFC';
      ctx.fillText(\`\${st.value}\${st.suffix}\`, x, y);

      ctx.font = \`500 \${Math.round(unit * 0.026)}px "Plus Jakarta Sans", system-ui, sans-serif\`;
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(st.label, x, y + unit * 0.09);

      if (i < stats.length - 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(x + colW * 0.5, y - unit * 0.08, 1, unit * 0.17);
      }
    });

    // Tag penutup
    const ctaIn = easeOutCubic(range(t, 5.4, 6.2));
    ctx.globalAlpha = ctaIn * fadeOut;
    const badgeW = unit * 0.42;
    const badgeH = unit * 0.075;
    ctx.fillStyle = '#E8A838';
    ctx.beginPath();
    ctx.roundRect(cx - badgeW / 2, cy + unit * 0.2, badgeW, badgeH, unit * 0.014);
    ctx.fill();
    ctx.fillStyle = '#0D0F12';
    ctx.font = \`700 \${Math.round(unit * 0.028)}px "Plus Jakarta Sans", system-ui, sans-serif\`;
    ctx.textBaseline = 'middle';
    ctx.fillText('Siap Ekspor Video', cx, cy + unit * 0.2 + badgeH / 2);
    ctx.restore();
  }

  // Progress bar bawah super tipis
  ctx.fillStyle = '#E8A838';
  ctx.fillRect(marginX, height * 0.91 - 1, (width - marginX * 2) * p, 2);
}`,
  },
  {
    id: 'orbital-crystal-3d',
    title: 'Orbital Kristal 3D',
    category: 'Three.js 3D',
    mode: 'threejs',
    aspect: '16:9',
    duration: 8,
    accentColor: '#60A5FA',
    musicPreset: 'ambient',
    description: 'Patung metalik TorusKnot dengan cincin satelit titanium, pantulan studio RoomEnvironment, dan orbit kamera sinematik.',
    narrationSuggestion: 'Presisi geometri tiga dimensi dalam cahaya studio lembut. Setiap pantulan dan orbit bergerak mulus mengikuti waktu.',
    code: `function createMotionScene({ THREE, RoomEnvironment, canvas, width, height, duration }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0B0E14');
  scene.fog = new THREE.FogExp2('#0B0E14', 0.065);

  // Environment refleksi studio
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
  camera.position.set(0, 1.4, 7.6);

  // Rig lampu 3 titik hangat / dingin
  const hemi = new THREE.HemisphereLight('#93C5FD', '#1E293B', 0.75);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#FFE4B5', 2.8);
  keyLight.position.set(5, 7, 5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#60A5FA', 2.2);
  rimLight.position.set(-6, 3, -5);
  scene.add(rimLight);

  // Grup utama komposit
  const heroGroup = new THREE.Group();
  scene.add(heroGroup);

  // Inti TorusKnot emas hangat
  const coreGeo = new THREE.TorusKnotGeometry(1.15, 0.34, 220, 32, 2, 3);
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: '#D99B38',
    metalness: 0.94,
    roughness: 0.18,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  heroGroup.add(coreMesh);

  // Bola prisma gelap di tengah
  const innerGeo = new THREE.IcosahedronGeometry(0.68, 1);
  const innerMat = new THREE.MeshStandardMaterial({
    color: '#1E293B',
    metalness: 0.4,
    roughness: 0.55,
    wireframe: true,
  });
  const innerMesh = new THREE.Mesh(innerGeo, innerMat);
  heroGroup.add(innerMesh);

  // Cincin orbital titanium 1 & 2
  const ring1Geo = new THREE.TorusGeometry(2.35, 0.045, 24, 140);
  const ring1Mat = new THREE.MeshStandardMaterial({
    color: '#CBD5E1',
    metalness: 0.9,
    roughness: 0.25,
  });
  const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
  ring1.rotation.x = Math.PI * 0.42;
  heroGroup.add(ring1);

  const ring2Geo = new THREE.TorusGeometry(2.95, 0.025, 20, 160);
  const ring2Mat = new THREE.MeshStandardMaterial({
    color: '#E8A838',
    metalness: 0.88,
    roughness: 0.32,
  });
  const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
  ring2.rotation.x = -Math.PI * 0.3;
  ring2.rotation.y = Math.PI * 0.22;
  heroGroup.add(ring2);

  // Satelit node orbit
  const satGroup = new THREE.Group();
  const satGeo = new THREE.OctahedronGeometry(0.16, 0);
  const satMat = new THREE.MeshStandardMaterial({
    color: '#F8FAFC',
    metalness: 0.85,
    roughness: 0.2,
    emissive: '#38BDF8',
    emissiveIntensity: 0.35,
  });
  const sats = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(satGeo, satMat);
    satGroup.add(m);
    sats.push(m);
  }
  heroGroup.add(satGroup);

  // Lantai grid halus
  const grid = new THREE.GridHelper(32, 32, '#2B3548', '#161C28');
  grid.position.y = -2.85;
  scene.add(grid);

  // Starfield partikel deterministik
  const pCount = 420;
  const positions = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    const h1 = Math.sin(i * 12.9898) * 43758.5453;
    const h2 = Math.sin(i * 78.233) * 43758.5453;
    const h3 = Math.sin(i * 39.425) * 43758.5453;
    const r = 6 + (h1 - Math.floor(h1)) * 12;
    const theta = (h2 - Math.floor(h2)) * Math.PI * 2;
    const phi = Math.acos(2 * (h3 - Math.floor(h3)) - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.6;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#CBD5E1',
    size: 0.06,
    transparent: true,
    opacity: 0.65,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  function render(t) {
    const p = Math.min(1, Math.max(0, t / duration));
    const angle = p * Math.PI * 2;

    // Intro zoom mulus
    const intro = 1 - Math.pow(1 - Math.min(1, t / 1.4), 3);
    const camRadius = 9.8 - intro * 2.3 + Math.sin(angle) * 0.55;
    camera.position.x = Math.sin(angle * 0.5 + 0.35) * camRadius;
    camera.position.z = Math.cos(angle * 0.5 + 0.35) * camRadius;
    camera.position.y = 1.6 + Math.sin(angle) * 0.7;
    camera.lookAt(0, 0, 0);

    coreMesh.rotation.y = angle * 1.0;
    coreMesh.rotation.x = Math.sin(angle) * 0.35;
    coreMesh.scale.setScalar(0.7 + intro * 0.3);

    innerMesh.rotation.y = -angle * 1.5;
    innerMesh.rotation.z = angle * 0.5;

    ring1.rotation.z = angle * 0.8;
    ring2.rotation.z = -angle * 0.6;
    ring2.rotation.x = -Math.PI * 0.3 + Math.sin(angle) * 0.2;

    sats.forEach((sat, i) => {
      const a = angle + (i / sats.length) * Math.PI * 2;
      const rad = i % 2 === 0 ? 2.35 : 2.95;
      sat.position.set(
        Math.cos(a) * rad,
        Math.sin(a * 2 + i) * 0.85,
        Math.sin(a) * rad,
      );
      sat.rotation.x = angle * 2 + i;
      sat.rotation.y = angle * 1.5;
    });

    stars.rotation.y = angle * 0.08;
    heroGroup.position.y = Math.sin(angle * 2) * 0.14;

    renderer.render(scene, camera);
  }

  function dispose() {
    coreGeo.dispose();
    coreMat.dispose();
    innerGeo.dispose();
    innerMat.dispose();
    ring1Geo.dispose();
    ring1Mat.dispose();
    ring2Geo.dispose();
    ring2Mat.dispose();
    satGeo.dispose();
    satMat.dispose();
    starGeo.dispose();
    starMat.dispose();
    envTex.dispose();
    renderer.dispose();
  }

  return { render, dispose };
}`,
  },
  {
    id: 'data-story-chart',
    title: 'Visual Data Dinamis',
    category: 'Data & Grafik',
    mode: 'canvas2d',
    aspect: '16:9',
    duration: 8,
    accentColor: '#34D399',
    musicPreset: 'tech',
    description: 'Infografis pertumbuhan bulanan gaya editorial dengan batang bertahap, kurva tren berpendar, dan penyorotan angka kunci.',
    narrationSuggestion: 'Pertumbuhan audiens video pendek meningkat konsisten sepanjang tahun. Puncaknya terjadi di kuartal akhir dengan kenaikan tiga kali lipat.',
    code: `const easeOutQuart = (x) => 1 - Math.pow(1 - x, 4);
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));

const DATA = [
  { label: 'JAN', val: 28 },
  { label: 'FEB', val: 36 },
  { label: 'MAR', val: 33 },
  { label: 'APR', val: 48 },
  { label: 'MEI', val: 56 },
  { label: 'JUN', val: 64 },
  { label: 'JUL', val: 72 },
  { label: 'AGU', val: 85 },
  { label: 'SEP', val: 94 },
];

function renderFrame(ctx, t, duration, width, height) {
  const unit = Math.min(width, height);
  ctx.fillStyle = '#0D1014';
  ctx.fillRect(0, 0, width, height);

  // Subtle top glow
  const glow = ctx.createRadialGradient(width * 0.72, height * 0.25, 0, width * 0.72, height * 0.25, unit * 0.72);
  glow.addColorStop(0, 'rgba(52, 211, 153, 0.14)');
  glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const padX = width * 0.085;
  const headerY = height * 0.13;
  const headIn = easeOutCubic(seg(t, 0.1, 0.9));

  // Header
  ctx.save();
  ctx.globalAlpha = headIn;
  ctx.fillStyle = '#34D399';
  ctx.font = \`600 \${Math.round(unit * 0.022)}px "JetBrains Mono", monospace\`;
  ctx.textAlign = 'left';
  ctx.fillText('LAPORAN PERTUMBUHAN KREATOR 2026', padX, headerY + (1 - headIn) * 14);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = \`700 \${Math.round(unit * 0.068)}px "Bricolage Grotesque", system-ui, sans-serif\`;
  ctx.fillText('Produksi Video Naik 3,3x', padX, headerY + unit * 0.085 + (1 - headIn) * 18);

  // Angka hero kanan
  const heroVal = Math.round(94 * easeOutQuart(seg(t, 0.5, 2.8)));
  ctx.textAlign = 'right';
  ctx.fillStyle = '#34D399';
  ctx.font = \`700 \${Math.round(unit * 0.11)}px "Bricolage Grotesque", system-ui, sans-serif\`;
  ctx.fillText(\`+\${heroVal}%\`, width - padX, headerY + unit * 0.07);
  ctx.fillStyle = '#94A3B8';
  ctx.font = \`500 \${Math.round(unit * 0.023)}px "Plus Jakarta Sans", system-ui, sans-serif\`;
  ctx.fillText('Retensi Penonton', width - padX, headerY + unit * 0.115);
  ctx.restore();

  // Area grafik
  const chartLeft = padX;
  const chartRight = width - padX;
  const chartTop = height * 0.36;
  const chartBottom = height * 0.84;
  const chartW = chartRight - chartLeft;
  const chartH = chartBottom - chartTop;

  // Garis grid horizontal
  const gridIn = easeOutCubic(seg(t, 0.3, 1.0));
  ctx.save();
  ctx.globalAlpha = gridIn;
  ctx.textAlign = 'right';
  ctx.font = \`500 \${Math.round(unit * 0.02)}px "JetBrains Mono", monospace\`;
  for (let i = 0; i <= 4; i++) {
    const gy = chartBottom - (chartH / 4) * i;
    ctx.strokeStyle = i === 0 ? 'rgba(241,245,249,0.22)' : 'rgba(241,245,249,0.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(chartLeft, gy);
    ctx.lineTo(chartRight, gy);
    ctx.stroke();
    ctx.fillStyle = '#64748B';
    ctx.fillText(\`\${i * 25}\`, chartLeft - unit * 0.018, gy + 4);
  }
  ctx.restore();

  // Batang bertahap
  const slotW = chartW / DATA.length;
  const barW = slotW * 0.56;
  const points = [];

  DATA.forEach((d, idx) => {
    const grow = easeOutQuart(seg(t, 0.55 + idx * 0.16, 1.9 + idx * 0.16));
    const x = chartLeft + idx * slotW + (slotW - barW) / 2;
    const h = (d.val / 100) * chartH * grow;
    const y = chartBottom - h;
    points.push({ x: x + barW / 2, y, val: d.val, label: d.label, grow });

    const isPeak = idx === DATA.length - 1;
    const grad = ctx.createLinearGradient(0, y, 0, chartBottom);
    if (isPeak) {
      grad.addColorStop(0, '#34D399');
      grad.addColorStop(1, 'rgba(52, 211, 153, 0.18)');
    } else {
      grad.addColorStop(0, '#334155');
      grad.addColorStop(1, 'rgba(30, 41, 59, 0.25)');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, Math.max(2, h), [unit * 0.01, unit * 0.01, 0, 0]);
    ctx.fill();

    // Label bulan
    ctx.fillStyle = isPeak ? '#F8FAFC' : '#64748B';
    ctx.font = \`600 \${Math.round(unit * 0.02)}px "JetBrains Mono", monospace\`;
    ctx.textAlign = 'center';
    ctx.fillText(d.label, x + barW / 2, chartBottom + unit * 0.042);

    // Nilai kecil di atas batang
    if (grow > 0.35) {
      ctx.globalAlpha = clamp01((grow - 0.35) / 0.65);
      ctx.fillStyle = isPeak ? '#34D399' : '#CBD5E1';
      ctx.font = \`600 \${Math.round(unit * 0.021)}px "JetBrains Mono", monospace\`;
      ctx.fillText(\`\${Math.round(d.val * grow)}\`, x + barW / 2, y - unit * 0.022);
      ctx.globalAlpha = 1;
    }
  });

  // Kurva tren garis halus
  const lineReveal = easeOutCubic(seg(t, 2.2, 4.4));
  if (lineReveal > 0.02) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(chartLeft, chartTop - unit * 0.1, chartW * lineReveal + 12, chartH + unit * 0.2);
    ctx.clip();

    ctx.strokeStyle = '#E8A838';
    ctx.lineWidth = Math.max(2.5, unit * 0.005);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();

    points.forEach((pt, idx) => {
      ctx.fillStyle = idx === points.length - 1 ? '#E8A838' : '#0D1014';
      ctx.strokeStyle = '#E8A838';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, unit * 0.0085, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  // Callout puncak di akhir
  const calloutIn = easeOutCubic(seg(t, 4.2, 5.1));
  if (calloutIn > 0.01) {
    const last = points[points.length - 1];
    ctx.save();
    ctx.globalAlpha = calloutIn;
    const pulse = 1 + Math.sin(t * 5) * 0.14;
    ctx.strokeStyle = 'rgba(232, 168, 56, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(last.x, last.y, unit * 0.028 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Footer
  ctx.fillStyle = '#475569';
  ctx.font = \`400 \${Math.round(unit * 0.019)}px "Plus Jakarta Sans", system-ui, sans-serif\`;
  ctx.textAlign = 'left';
  ctx.fillText('Sumber: Simulasi Data Studio · Gerak Studio', chartLeft, height * 0.935);
}`,
  },
  {
    id: 'topo-wave-3d',
    title: 'Gelombang Topologi 3D',
    category: 'Three.js 3D',
    mode: 'threejs',
    aspect: '16:9',
    duration: 8,
    accentColor: '#F59E0B',
    musicPreset: 'energetic',
    description: 'Lanskap gelombang matematis 3D dengan wireframe emas, fog horizon gelap, dan terbang rendah kamera sinematik.',
    narrationSuggestion: 'Setiap gelombang tercipta dari persamaan matematika murni. Mengalir tanpa batas dengan ritme kamera udara yang stabil.',
    code: `function createMotionScene({ THREE, canvas, width, height, duration }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090B0E');
  scene.fog = new THREE.Fog('#090B0E', 10, 32);

  const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);

  const hemi = new THREE.HemisphereLight('#E2E8F0', '#1E1B18', 0.55);
  scene.add(hemi);

  const dir = new THREE.DirectionalLight('#FDE68A', 2.4);
  dir.position.set(8, 12, 4);
  scene.add(dir);

  const rim = new THREE.DirectionalLight('#60A5FA', 1.2);
  rim.position.set(-8, 6, -10);
  scene.add(rim);

  const segX = 72;
  const segY = 72;
  const geo = new THREE.PlaneGeometry(34, 34, segX, segY);
  geo.rotateX(-Math.PI / 2);
  const basePos = geo.attributes.position.array.slice();

  const solidMat = new THREE.MeshStandardMaterial({
    color: '#171C24',
    metalness: 0.6,
    roughness: 0.45,
    flatShading: true,
  });
  const solidMesh = new THREE.Mesh(geo, solidMat);
  scene.add(solidMesh);

  const wireMat = new THREE.MeshBasicMaterial({
    color: '#E8A838',
    wireframe: true,
    transparent: true,
    opacity: 0.34,
  });
  const wireMesh = new THREE.Mesh(geo, wireMat);
  wireMesh.position.y = 0.03;
  scene.add(wireMesh);

  // Matahari geometris di horizon
  const sunGeo = new THREE.CircleGeometry(3.6, 64);
  const sunMat = new THREE.MeshBasicMaterial({ color: '#E8A838' });
  const sun = new THREE.Mesh(sunGeo, sunMat);
  sun.position.set(0, 4.2, -22);
  scene.add(sun);

  const sunRingGeo = new THREE.RingGeometry(4.0, 4.18, 64);
  const sunRingMat = new THREE.MeshBasicMaterial({
    color: '#FDE68A',
    transparent: true,
    opacity: 0.45,
  });
  const sunRing = new THREE.Mesh(sunRingGeo, sunRingMat);
  sunRing.position.set(0, 4.2, -22.05);
  scene.add(sunRing);

  function render(t) {
    const p = Math.min(1, Math.max(0, t / duration));
    const phase = p * Math.PI * 2;
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const ix = i * 3;
      const x = basePos[ix];
      const z = basePos[ix + 2];
      const d = Math.hypot(x * 0.8, z * 0.8);
      const y =
        Math.sin(x * 0.42 + phase) * 0.85 +
        Math.cos(z * 0.36 - phase) * 0.85 +
        Math.sin(d * 0.55 - phase * 2) * 0.55;
      pos.array[ix + 1] = y;
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    camera.position.x = Math.sin(phase) * 3.2;
    camera.position.y = 4.6 + Math.sin(phase * 2) * 0.45;
    camera.position.z = 11.8 - Math.cos(phase) * 1.4;
    camera.lookAt(0, 0.8, -8);

    sun.scale.setScalar(0.95 + Math.sin(phase) * 0.05);
    sunRing.rotation.z = phase;

    renderer.render(scene, camera);
  }

  function dispose() {
    geo.dispose();
    solidMat.dispose();
    wireMat.dispose();
    sunGeo.dispose();
    sunMat.dispose();
    sunRingGeo.dispose();
    sunRingMat.dispose();
    renderer.dispose();
  }

  return { render, dispose };
}`,
  },
  {
    id: 'vertical-reels-intro',
    title: 'Reels Vertikal 9:16',
    category: 'Sosial Media',
    mode: 'canvas2d',
    aspect: '9:16',
    duration: 6,
    accentColor: '#F43F5E',
    musicPreset: 'energetic',
    description: 'Intro vertikal energik untuk Reels/TikTok/Shorts dengan wipe warna tegas, ritme teks cepat, dan komposisi mobile.',
    narrationSuggestion: 'Tiga detik pertama menentukan segalanya. Buat motion graphic tajam langsung dari kode, gratis tanpa langganan.',
    code: `const easeOutExpo = (x) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeInOutExpo = (x) =>
  x === 0 ? 0 : x === 1 ? 1 : x < 0.5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));

function renderFrame(ctx, t, duration, width, height) {
  const unit = Math.min(width, height);
  const cx = width * 0.5;
  const cy = height * 0.5;

  // Latar belakang berenergi
  ctx.fillStyle = '#0C0A0F';
  ctx.fillRect(0, 0, width, height);

  // Panel wipe diagonal
  const wipe1 = easeInOutExpo(seg(t, 0, 0.9));
  ctx.save();
  ctx.fillStyle = '#18131F';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(width, height);
  ctx.lineTo(width, height * (1 - wipe1 * 1.15));
  ctx.lineTo(0, height * (1 - wipe1 * 0.9));
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Pita aksen vertikal bergerak
  const stripeX = ((t * 0.28) % 1) * width;
  ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
  ctx.fillRect(stripeX - unit * 0.08, 0, unit * 0.03, height);
  ctx.fillStyle = 'rgba(232, 168, 56, 0.14)';
  ctx.fillRect(width - stripeX, 0, unit * 0.015, height);

  // Beat 1: 0 - 2s
  const b1 = t < 2.2;
  if (b1) {
    const enter = easeOutExpo(seg(t, 0.1, 0.75));
    const exit = 1 - easeInOutExpo(seg(t, 1.8, 2.2));
    ctx.save();
    ctx.globalAlpha = exit;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#F43F5E';
    ctx.font = \`700 \${Math.round(unit * 0.34)}px "Bricolage Grotesque", system-ui, sans-serif\`;
    ctx.fillText('03', cx, cy - unit * 0.18 + (1 - enter) * 60);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = \`700 \${Math.round(unit * 0.11)}px "Bricolage Grotesque", system-ui, sans-serif\`;
    ctx.fillText('DETIK PERTAMA', cx, cy + unit * 0.14 + (1 - enter) * 40);

    ctx.fillStyle = '#94A3B8';
    ctx.font = \`500 \${Math.round(unit * 0.048)}px "Plus Jakarta Sans", system-ui, sans-serif\`;
    ctx.fillText('Menentukan segalanya', cx, cy + unit * 0.27 + (1 - enter) * 28);
    ctx.restore();
  }

  // Beat 2: 2.0 - 4.1s
  if (t >= 2.0 && t < 4.2) {
    const enter = easeOutExpo(seg(t, 2.05, 2.7));
    const exit = 1 - easeInOutExpo(seg(t, 3.8, 4.2));
    ctx.save();
    ctx.globalAlpha = exit;
    const bandH = unit * 0.26;
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(0, cy - bandH / 2, width * enter, bandH);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = \`700 \${Math.round(unit * 0.105)}px "Bricolage Grotesque", system-ui, sans-serif\`;
    ctx.fillText('KODE → MP4', cx, cy);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = \`600 \${Math.round(unit * 0.05)}px "JetBrains Mono", monospace\`;
    ctx.fillText('THREE.JS + CANVAS + SUARA', cx, cy + unit * 0.28);
    ctx.restore();
  }

  // Beat 3: 4.0 - duration
  if (t >= 3.95) {
    const enter = easeOutExpo(seg(t, 4.0, 4.7));
    ctx.save();
    ctx.globalAlpha = enter;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Kotak aksen atas
    const bw = unit * 0.68;
    const bh = unit * 0.14;
    ctx.fillStyle = '#E8A838';
    ctx.beginPath();
    ctx.roundRect(cx - bw / 2, cy - unit * 0.22 + (1 - enter) * 32, bw, bh, unit * 0.025);
    ctx.fill();

    ctx.fillStyle = '#0D0F12';
    ctx.font = \`700 \${Math.round(unit * 0.068)}px "Bricolage Grotesque", system-ui, sans-serif\`;
    ctx.fillText('GERAK STUDIO', cx, cy - unit * 0.15 + (1 - enter) * 32);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = \`700 \${Math.round(unit * 0.092)}px "Bricolage Grotesque", system-ui, sans-serif\`;
    ctx.fillText('Gratis Tanpa', cx, cy + unit * 0.08 + (1 - enter) * 28);
    ctx.fillStyle = '#F43F5E';
    ctx.fillText('Langganan.', cx, cy + unit * 0.2 + (1 - enter) * 28);
    ctx.restore();
  }

  // Bingkai progress vertikal atas
  const p = clamp01(t / duration);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(width * 0.08, height * 0.06, width * 0.84, 5);
  ctx.fillStyle = '#F43F5E';
  ctx.fillRect(width * 0.08, height * 0.06, width * 0.84 * p, 5);
}`,
  },
];
