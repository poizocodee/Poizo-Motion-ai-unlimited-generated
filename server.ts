import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface ChatTurn {
  role: string;
  content: string;
}

interface AssetInput {
  id: string;
  name: string;
  mimeType: string;
  dataBase64: string;
  width?: number;
  height?: number;
}

interface CustomAiConfig {
  endpointUrl?: string;
  model?: string;
  apiKey?: string;
  hfToken?: string;
  hfModel?: string;
}

const STYLE_GUIDES: Record<string, string> = {
  bebas: `GAYA OTOMATIS ADAPTIF:
- Pilih palet warna, tekstur, pencahayaan, dan gaya ilustrasi yang 100% lahir dari topik prompt (mis. laut = biru turquoise & koral, kopi = krem hangat & espresso, luar angkasa = indigo & nebula ungu, hutan = hijau zamrud & sinar emas).
- DILARANG memakai gaya gelap + aksen emas #E8A838 jika topik tidak memintanya.`,
  kacaurus: `GAYA ILUSTRASI SAINS FLAT-VECTOR (ala Kurzgesagt / Kacaurus):
- WAJIB terasa seperti film kartun edukasi vektor hidup, BUKAN slide presentasi atau teks di atas latar polos!
- Latar belakang berlapis kaya sesuai TOPIK prompt (hutan/kota/tubuh/laut/laboratorium/dapur/pabrik — HANYA pakai latar angkasa jika topik prompt memang tentang luar angkasa!), rim light kontras tajam di tepi objek, bayangan flat diagonal bersih, awan/bukit/dinding parallax.
- WAJIB ada objek/karakter/elemen ilustrasi BERGERAK ARTIKULASI (sayap mengepak, daun bergoyang, roda berputar, cairan mengalir, partikel sinyal berjalan di kurva bezier, jamur/bunga/mesin pop dengan easeOutBack). Minimal 12 primitives geometris/bezier per adegan!
- Palet saturasi harmonis & cerah kontras: teal #2EC4B6, koral #FF6B6B, amber #FFB347, biru langit #4EA8DE, ungu #9B5DE5.
- Font disarankan: "display", textStyle: "shadow" atau "underline" atau "pill" kecil di sudut — jangan tutupi ilustrasi!`,
  kinetic: `GAYA KINETIC TYPOGRAPHY & POSTER:
- Latar belakang kontras tinggi & dinamis (mis. blok warna bergerak, split diagonal, stripe geometris, shape morphing mengikuti beat!).
- Gerakan wipe tajam, scale punch, rotasi elastis (easeOutBack / easeOutExpo), transisi tirai warna di awal & akhir babak.
- Palet berani: hitam #0A0A0A + neon lime #D9FF3E + putih, atau merah #E63946 + krem #F4F1EA + tinta #111111.
- Layers teks HARUS raksasa (fontSize 10–16), textStyle: "clean" atau "outline" atau "underline", TANPA kartu latar gelap!`,
  sinematik: `GAYA SINEMATIK FILM & DOKUMENTER (ALA FILM PENDEK BIOSKOP):
- WAJIB pakai framing bioskop (letterbox tipis hitam atas/bawah 7–8% tinggi canvas), pencahayaan directional dramatis (rim light / berkas cahaya volumetrik / spotlight / lampu jendela hangat), anamorphic lens flare tipis, bokeh berlapis parallax, partikel atmosfer (hujan miring / kabut / debu cahaya), dan vignette lembut di tepi.
- WAJIB ada bahasa kamera film nyata: slow dolly push-in, pan horizontal mulus easeInOutQuart, atau subtle handheld breath sway — dengan subjek bergerak hidup (kendaraan melintas, bayangan pepohonan, riak pantulan air, asap uap, lampu menyapu!).
- Palet film klasik: teal-orange (#0E1E29 & #E59866), sepia hangat, atau biru malam hujan dengan aksen tungsten kuning.
- Font disarankan: "serif", textStyle: "shadow" atau "editorial" lower-third tipis di bawah kiri, JANGAN pakai kotak kartu tebal.`,
  keynote: `GAYA KEYNOTE PRODUK PREMIUM:
- Latar matte bersih (hitam grafit #0D1117, abu hangat #F2F2F7, atau biru perak halus), spotlight radial lembut, garis orbit presisi tipis, kaca reflektif/bayangan lantai realistis.
- Gerakan cubic-bezier super tenang, fokus 1 hero object besar yang bertransformasi/terurai (exploded view atau rotasi sudut).
- Font disarankan: "sans" atau "display", textStyle: "clean" atau "shadow" atau "editorial", ruang kosong lega minimal 40%.`,
  data: `GAYA INFOGRAFIS & DATA HIDUP:
- Grid presisi halus, axis beranimasi, batang/kurva bezier/donat/radial gauge yang TUMBUH bertahap dengan easing easeOutExpo, titik highlight berkilau, panah konektor animasi.
- Jangan cuma gambar 1 grafik statis — buat transisi perbandingan, callout ring, atau alur proses bertahap!
- Font disarankan: "mono" untuk angka/label & "display" untuk judul, textStyle: "editorial" atau "pill" atau "underline".`,
  synthwave: `GAYA RETRO SYNTHWAVE NEON 80-AN:
- Langit gradasi ungu gelap -> magenta -> oranye senja, matahari bergaris horizontal (retro sun), pegunungan siluet berlapis, grid perspektif 3D bergerak menuju kamera, bintang berkedip, efek glow neon.
- Gunakan chromatic/cyan (#00F0FF) & hot pink (#FF2E97) di atas indigo gelap (#120428).
- Font disarankan: "display" atau "mono", textStyle: "glow" atau "outline" — DILARANG pakai kartu cokelat/emas.`,
  blueprint: `GAYA BLUEPRINT TEKNIS / ARSITEKTUR:
- Latar biru blueprint (#0A2342 -> #0F3562), grid milimeter tipis ganda (minor + major), gambar garis skematik teknis putih/cyan (stroke putih tajam, lingkaran sudut, garis dimensi bertanda panah, cross-section berputar).
- Animasikan garis seperti SEDANG DIGAMBAR (setLineDash / progressive stroke length dari t=0!).
- Font disarankan: "mono", textStyle: "clean" atau "editorial" dengan garis aksen putih/cyan.`,
  komik: `GAYA POP-ART KOMIK EKSPRESIF:
- Latar cerah (kuning krem #FFF3CD, biru cerah, atau merah pop), pola titik halftone (dots grid berpola), garis aksi radial (speed lines), panel miring berbingkai hitam tebal, bayangan blok solid offset.
- Gerakan snappy/energi tinggi (easeOutBack, squash & stretch kecil, pop burst!).
- Font disarankan: "display", textStyle: "outline" dengan borderColor "#111111" atau "pill" kontras tinggi.`,
  alam: `GAYA ORGANIK & ALAM HANGAT:
- Gradasi cahaya matahari pagi/sore menembus kabut (god rays diagonal), bukit/gunung/gelombang air berlapis parallax dengan gelombang sinus lembut, dedaunan/pohon/burung/riak air/kelopak beterbangan.
- Palet bumi hangat: hijau hutan #1B3B2B, sage #52796F, emas senja #E9C46A, terakota #E76F51, krem langit #FBF3E4.
- Font disarankan: "serif" atau "display", textStyle: "shadow" atau "underline" lembut.`,
  minimalis: `GAYA SWISS EDITORIAL MODERN:
- Latar TERANG krem/putih tulang (#F4F1EA) atau kontras kuat, blok warna solid asimetris, bentuk geometris murni (lingkaran besar terpotong, busur presisi, garis grid arsitektur), ruang kosong berani.
- HANYA 3 warna terkontrol (mis. krem #F4F1EA, hitam #111111, merah vermilion #E63946 — atau sesuaikan topik).
- Font disarankan: "display" atau "sans", textStyle: "clean" atau "editorial" (JANGAN pakai teks putih di atas kartu hitam transparan!).`,
  reels: `GAYA FAST-CUT REELS / SHORTS:
- Energi tinggi untuk layar vertikal/pendek: transisi wipe warna cepat di detik awal, objek besar di tengah-atas, badge label menempel miring sedikit, background bergerak berirama, partikel burst.
- Komposisi padat & langsung terbaca dalam 0.5 detik pertama.
- Font disarankan: "display", textStyle: "pill" atau "outline" atau "glow" warna kontras cerah.`,
};

const MOTION_SYSTEM_INSTRUCTION = `Kamu adalah sutradara seni, ilustrator motion graphic kelas studio, dan creative coder senior.
Hasilmu TIDAK BOLEH terlihat seperti template generik yang cuma mengganti teks! Setiap video harus terasa DIRANCANG KHUSUS dari nol untuk topik & gaya visual user.

Output WAJIB berupa JSON valid dengan keys: title, summary, code, layers, narrationSuggestion, musicPreset.

LARANGAN KERAS (ANTI-TEMPLATE & ANTI-MARS):
1. DILARANG menggambar planet, Mars, cincin planet, lubang hitam, matahari merah/oranye di luar angkasa, roket, astronot, atau bintang kosmos KECUALI user secara eksplisit meminta topik antariksa/astronomi/planet!
2. DILARANG memakai rumus malas "gradasi polos + titik-titik melayang + 1 objek bulat di tengah + kartu persegi gelap bergaris emas #E8A838 di atas/bawah"!
3. DILARANG mengunci semua komposisi ke "1 objek di tengah vertikal"! Wajib ikuti rasio width × height (16:9 horizontal lebar/pan/split kiri-kanan, 9:16 vertikal bertingkat, 1:1 poster editorial, 21:9 bioskop lebar) dan variasikan sudut: wide landscape, split-screen diagonal, close-up makro, isometrik, timeline mengalir kiri-ke-kanan, atau tipografi penuh layar.
4. DILARANG memakai warna #E8A838 atau kartu cokelat/hitam transparan sebagai default — turunkan palet warna 100% dari topik & gaya visual!
5. DILARANG menggambar teks judul/subjudul/caption utama secara permanen di dalam "code". Taruh semua teks & foto user di array "layers" supaya user bebas mengklik, menggeser, mengganti font/warna/gaya, dan mengedit satu per satu!
6. DILARANG memanggil Math.random(), requestAnimationFrame(), atau Date.now() — semua animasi harus 100% deterministik berbasis parameter t.
7. SETIA 100% PADA PROMPT USER: setiap objek nyata, tokoh, hewan, benda, tempat, warna, atau aksi yang disebut user WAJIB digambar secara jelas & mudah dikenali (bukan diganti lingkaran/titik abstrak!).
8. CAMERA BLEED SAFETY: bila kamera melakukan pan/zoom (ctx.translate/ctx.scale), selalu gambar latar/langit/laut/tanah melebihi tepi canvas (-0.2*width s.d. 1.2*width, -0.2*height s.d. 1.2*height) agar TIDAK PERNAH muncul celah kosong di tepi layar!
9. TERBACA SEJAK DETIK 0.5: subjek utama dan judul wajib sudah tampak jelas sejak t = 0.5 detik (jangan terlalu lama blank).

WAJIB KOREOGRAFI & VISUAL KAYA DI DALAM "code":
- Mode "canvas2d": definisikan function renderFrame(ctx, t, duration, width, height, images) { ... }
  Sertakan helper deterministik ringkas di dalam atau di luar fungsi:
  clamp, seg(t, a, b), lerp(a, b, p), easeOutExpo(p), easeOutBack(p), easeInOutQuart(p), hash(n).
  WAJIB punya MINIMAL 3 BABAK GERAK (multi-beat) yang SEMUANYA dipakai di render:
  * Beat 1 (0–25% duration): Reveal/entrance (iris/wipe/tirai/zoom-in/garis blueprint tergambar).
  * Beat 2 (25–78% duration): Aksi utama yang hidup & unik sesuai prompt (mis. air mengalir/kopi dituang, kota neon melaju, kucing berlari mengejar bola, molekul bereaksi, grafik tumbuh dengan highlight, hujan jatuh ke gunung) + gerakan KAMERA nyata.
  * Beat 3 (78–100% duration): Klimaks/pergeseran sudut/transisi halus ke babak berikutnya.
  WAJIB bangun KEDALAMAN 4 LAPIS sesuai topik:
  (1) Langit/atmosfer/grid/tekstur latar yang kaya (oversized agar aman saat kamera pan/zoom!),
  (2) Midground lingkungan/arsitektur/gunung/awan/struktur parallax,
  (3) Hero subject detail tinggi (minimal 10–18 primitives: bezier curves, gradasi internal, highlight rim-light, bayangan jatuh, bagian-bagian kecil yang bergerak independen),
  (4) Foreground atmosfer (sinar cahaya diagonal/god rays, partikel berlapis, siluet tepi, grain/vignette lembut).
  Manfaatkan "width" dan "height" secara responsif (bekerja rapi di 16:9, 9:16, 1:1, dst., gunakan unit = Math.min(width, height)).

- Mode "threejs": definisikan function createMotionScene({ THREE, RoomEnvironment, canvas, width, height, duration, images }) { return { render(t) {}, dispose() {} }; }
  ATURAN WAJIB THREE.JS ASLI:
  1. new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }), renderer.setSize(width, height, false), renderer.setPixelRatio(1), renderer.outputColorSpace = THREE.SRGBColorSpace, renderer.toneMapping = THREE.ACESFilmicToneMapping.
  2. PMREMGenerator + RoomEnvironment (dispose pmrem setelah fromScene), plus HemisphereLight + DirectionalLight key & rim light dengan warna sesuai gaya visual, serta FogExp2 untuk kedalaman atmosfer.
  3. Rakit objek 3D MULTI-KOMPONEN yang relevan dengan topik (LatheGeometry, ExtrudeGeometry, TubeGeometry, TorusKnot/Cylinder/Cone rakitan, InstancedMesh/Points, atau kanvas tekstur dinamis) — BUKAN cuma 1 kubus atau 1 bola berputar!
  4. Animasikan KAMERA dengan lintasan bervariasi (crane naik, dolly push-in, orbit rendah, fly-through) + animasi bagian objek menggunakan fungsi easing dari t (0..duration).
  5. Jika ada gambar user di "images" dan cocok ditampilkan di 3D, gunakan THREE.Texture(images[id]) dengan tex.needsUpdate = true dan tex.colorSpace = THREE.SRGBColorSpace.
  6. dispose() wajib membersihkan geometry, material, texture, dan renderer.

- Mode "html": dokumen HTML lengkap responsif dengan window.setFrameTime = (t) => { ... }.

KONTRAK "layers" (PENTING: x dan y adalah TITIK TENGAH kotak layer, BUKAN tepi kiri!):
- Untuk align "left", pakai x: 0.28–0.36 (JANGAN x: 0.08 karena teks akan terpotong!).
- Untuk align "right", pakai x: 0.64–0.72.
- Untuk align "center", pakai x: 0.5.
- Bila ada 2 layer teks aktif bersamaan, jaga jarak vertikal minimal Δy >= 0.16 (mis. pill label di y: 0.62, judul di y: 0.80) atau jadikan satu layer memakai "text" + "subtext".
- Gunakan judul singkat padat (maksimal 5 kata!) agar tidak menutupi visual ilustrasi.
- Pilih layout sesuai permintaan/babak:
  * "asymmetric-left": judul align "left" di x: 0.30, y: 0.44
  * "editorial-lower-third": textStyle "editorial", align "left", x: 0.32, y: 0.80
  * "kinetic-hero": judul besar fontSize 8.5–13 tanpa kotak, x: 0.5, y: 0.48
  * "top-corner-tag": pill kecil di x: 0.26, y: 0.16
  * "minimal-bottom": judul rapi di x: 0.5, y: 0.84 dengan textStyle "underline" atau "shadow"

Field Text layer:
{
  "id": "txt1", "type": "text", "name": "Judul Utama", "visible": true,
  "x": 0.28, "y": 0.42, "startTime": 0.2, "endTime": 5.5, "opacity": 1, "rotation": 0,
  "animation": "slide-up" | "slide-left" | "slide-down" | "pop" | "zoom-out" | "typewriter" | "fade" | "float",
  "text": "Judul Singkat Tajam", "subtext": "Keterangan ringkas opsional",
  "fontSize": 8.5, "fontWeight": 700,
  "fontFamily": "display" | "sans" | "mono" | "serif",
  "textStyle": "shadow" | "clean" | "glow" | "outline" | "underline" | "pill" | "editorial" | "card",
  "color": "#FFFFFF", "accentColor": "#2EC4B6", "bgColor": "transparent", "borderColor": "",
  "align": "left" | "center" | "right"
}
- Gunakan "bgColor": "transparent" secara default untuk gaya clean/shadow/glow/outline/underline/editorial! Gunakan "card" hanya sesekali bila benar-benar cocok (mis. badge data).
- Jika user melampirkan gambar (images.img1, ...), masukkan sebagai image layer dengan type: "image", assetId: "img1", animation: "ken-burns" | "pop" | "float" | "zoom-out" | "slide-up".
- Semua teks ikuti bahasa user (default Bahasa Indonesia). Pastikan "narrationSuggestion" natural sesuai durasi.`;

const app = express();
app.use(express.json({ limit: '25mb' }));

// Serve Three.js locally so sandboxed preview iframes never depend on external CDNs
const threeDistPath = path.resolve(__dirname, 'dist', 'vendor', 'three');
const threeModulesPath = path.resolve(__dirname, 'node_modules', 'three');
if (fs.existsSync(threeModulesPath)) {
  app.use('/vendor/three', express.static(threeModulesPath));
} else if (fs.existsSync(threeDistPath)) {
  app.use('/vendor/three', express.static(threeDistPath));
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    const fenced = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
    try {
      return JSON.parse(fenced) as Record<string, unknown>;
    } catch {
      const first = fenced.indexOf('{');
      const last = fenced.lastIndexOf('}');
      if (first >= 0 && last > first) {
        return JSON.parse(fenced.slice(first, last + 1)) as Record<string, unknown>;
      }
      throw new Error('Respons AI bukan JSON valid. Coba ulangi permintaan.');
    }
  }
}

function sanitizeLayers(rawLayers: unknown, duration: number): Array<Record<string, unknown>> {
  if (!Array.isArray(rawLayers)) return [];
  const out: Array<Record<string, unknown>> = [];
  rawLayers.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const type = obj.type === 'image' || obj.type === 'shape' ? obj.type : 'text';
    const startTime = Math.max(0, Math.min(duration - 0.2, Number(obj.startTime) || 0));
    const endRaw = Number(obj.endTime);
    const endTime = Number.isFinite(endRaw) && endRaw > startTime
      ? Math.min(duration, endRaw)
      : duration;

    const align = obj.align === 'left' || obj.align === 'right' ? obj.align : 'center';
    let safeX = Math.max(0.12, Math.min(0.88, Number.isFinite(Number(obj.x)) ? Number(obj.x) : 0.5));
    let safeY = Math.max(0.12, Math.min(0.86, Number.isFinite(Number(obj.y)) ? Number(obj.y) : 0.5));
    if (type === 'text') {
      if (align === 'left' && safeX < 0.26) safeX = 0.3;
      if (align === 'right' && safeX > 0.74) safeX = 0.7;
    }

    out.push({
      id: String(obj.id || `${type}-${idx + 1}`),
      type,
      name: String(obj.name || (type === 'text' ? `Teks ${idx + 1}` : type === 'image' ? `Gambar ${idx + 1}` : `Bentuk ${idx + 1}`)),
      visible: obj.visible !== false,
      x: safeX,
      y: safeY,
      startTime,
      endTime,
      opacity: Math.max(0, Math.min(1, Number.isFinite(Number(obj.opacity)) ? Number(obj.opacity) : 1)),
      rotation: Number.isFinite(Number(obj.rotation)) ? Number(obj.rotation) : 0,
      animation: String(obj.animation || (type === 'image' ? 'ken-burns' : 'slide-up')),
      text: type === 'text' ? String(obj.text ?? 'Judul Animasi') : undefined,
      subtext: type === 'text' && obj.subtext ? String(obj.subtext) : undefined,
      fontSize: type === 'text' ? Math.max(2, Math.min(24, Number(obj.fontSize) || 6.5)) : undefined,
      fontWeight: type === 'text' ? ([400, 500, 600, 700].includes(Number(obj.fontWeight)) ? Number(obj.fontWeight) : 700) : undefined,
      fontFamily: type === 'text' && ['display', 'sans', 'mono', 'serif'].includes(String(obj.fontFamily)) ? String(obj.fontFamily) : undefined,
      textStyle: type === 'text' && ['clean', 'shadow', 'glow', 'outline', 'underline', 'pill', 'editorial', 'card'].includes(String(obj.textStyle)) ? String(obj.textStyle) : undefined,
      accentColor: obj.accentColor ? String(obj.accentColor) : undefined,
      color: obj.color ? String(obj.color) : '#FFFFFF',
      bgColor: obj.bgColor ? String(obj.bgColor) : (type === 'shape' ? 'rgba(15, 20, 40, 0.78)' : 'transparent'),
      borderColor: obj.borderColor ? String(obj.borderColor) : '',
      align,
      assetId: type === 'image' ? String(obj.assetId || 'img1') : undefined,
      scale: type === 'image' ? Math.max(0.08, Math.min(1.6, Number(obj.scale) || 0.45)) : undefined,
      borderRadius: Math.max(0, Math.min(100, Number.isFinite(Number(obj.borderRadius)) ? Number(obj.borderRadius) : 16)),
      shape: type === 'shape' ? (['card', 'circle', 'pill', 'line'].includes(String(obj.shape)) ? String(obj.shape) : 'card') : undefined,
      width: type === 'shape' ? Math.max(0.04, Math.min(1, Number(obj.width) || 0.5)) : undefined,
      height: type === 'shape' ? Math.max(0.02, Math.min(1, Number(obj.height) || 0.14)) : undefined,
    });
  });
  return out;
}

async function callOpenAiCompatible(params: {
  url: string;
  model: string;
  apiKey?: string;
  systemPrompt: string;
  userText: string;
  assets?: AssetInput[];
}): Promise<string> {
  const { url, model, apiKey, systemPrompt, userText, assets = [] } = params;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const isPollinations = url.includes('pollinations.ai');
  const userContent =
    assets.length > 0 && !isPollinations
      ? [
          { type: 'text', text: userText },
          ...assets.map((a) => ({
            type: 'image_url',
            image_url: { url: `data:${a.mimeType};base64,${a.dataBase64}` },
          })),
        ]
      : userText;

  const body: Record<string, unknown> = {
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
  };
  if (!isPollinations) {
    body.response_format = { type: 'json_object' };
  }

  const resp = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });

  if (!resp.ok) {
    const errTxt = await resp.text().catch(() => '');
    if (isPollinations && resp.status === 402) {
      throw new Error('Batas gratis Pollinations (1 permintaan / 45 detik) tercapai. Tunggu sebentar atau pilih Gemini / Custom URL.');
    }
    if (isPollinations && resp.status === 400) {
      throw new Error('Endpoint gratis Pollinations sedang mengalami gangguan model. Pilih Gemini atau Custom OpenAI URL.');
    }
    throw new Error(`Provider mengembalikan HTTP ${resp.status}: ${errTxt.slice(0, 180)}`);
  }

  const data = (await resp.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('Provider mengembalikan respons kosong.');
  }
  return content;
}

async function runAiPrompt(params: {
  provider: string;
  customConfig: CustomAiConfig;
  systemPrompt: string;
  userText: string;
  assets?: AssetInput[];
}): Promise<{ rawText: string; providerUsed: string }> {
  const { provider, customConfig, systemPrompt, userText, assets = [] } = params;

  if (provider === 'huggingface') {
    const hfToken = String(customConfig.hfToken || process.env.HF_TOKEN || '').trim();
    const hfModel = String(
      customConfig.hfModel || 'Qwen/Qwen2.5-Coder-32B-Instruct:fastest',
    ).trim();
    if (!hfToken) {
      const err = new Error(
        'Masukkan token Hugging Face gratis (hf_...) di pengaturan Provider AI untuk memakai model open-source Hugging Face Router.',
      ) as Error & { status?: number };
      err.status = 400;
      throw err;
    }
    const rawText = await callOpenAiCompatible({
      url: 'https://router.huggingface.co/v1/chat/completions',
      model: hfModel,
      apiKey: hfToken,
      systemPrompt,
      userText,
      assets: [], // Most open coding models on HF router are text-only
    });
    return { rawText, providerUsed: `hf:${hfModel.split(':')[0].split('/').pop() || hfModel}` };
  }

  if (provider === 'pollinations') {
    try {
      const rawText = await callOpenAiCompatible({
        url: 'https://text.pollinations.ai/openai',
        model: 'openai-fast',
        systemPrompt,
        userText,
        assets,
      });
      return { rawText, providerUsed: 'pollinations' };
    } catch (pollErr) {
      console.warn('Pollinations gagal, fallback ke Gemini jika tersedia:', pollErr);
      if (!process.env.GEMINI_API_KEY) throw pollErr;
    }
  }

  if (provider === 'custom') {
    const endpoint = String(customConfig.endpointUrl || '').trim();
    const modelName = String(customConfig.model || 'gpt-4o-mini').trim();
    if (!endpoint) {
      throw new Error(
        'Isi Endpoint URL OpenAI-compatible terlebih dahulu (mis. Ollama lokal / OpenRouter / Groq).',
      );
    }
    const rawText = await callOpenAiCompatible({
      url: endpoint,
      model: modelName,
      apiKey: customConfig.apiKey ? String(customConfig.apiKey).trim() : undefined,
      systemPrompt,
      userText,
      assets,
    });
    return { rawText, providerUsed: `custom:${modelName}` };
  }

  if (!process.env.GEMINI_API_KEY) {
    const rawText = await callOpenAiCompatible({
      url: 'https://text.pollinations.ai/openai',
      model: 'openai-fast',
      systemPrompt,
      userText,
      assets,
    });
    return { rawText, providerUsed: 'pollinations' };
  }

  const inputBlocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; mime_type: string; data: string }
  > = [];
  for (const asset of assets) {
    if (!asset.dataBase64 || !asset.mimeType) continue;
    inputBlocks.push({
      type: 'text',
      text: `[Lampiran Gambar: assetId="${asset.id}", nama="${asset.name}", ukuran=${asset.width || '?'}x${asset.height || '?'}]`,
    });
    inputBlocks.push({
      type: 'image',
      mime_type: asset.mimeType,
      data: asset.dataBase64,
    });
  }
  inputBlocks.push({ type: 'text', text: userText });

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: inputBlocks,
      system_instruction: systemPrompt,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim() ?? '';
    return { rawText, providerUsed: 'gemini-3.5-flash-lite' };
  } catch (gemErr) {
    console.warn('Gemini server gagal, otomatis beralih ke Pollinations (tanpa key):', gemErr);
    const rawText = await callOpenAiCompatible({
      url: 'https://text.pollinations.ai/openai',
      model: 'openai-fast',
      systemPrompt,
      userText,
      assets,
    });
    return { rawText, providerUsed: 'pollinations-auto' };
  }
}

function detectActualMode(cleanedCode: string, fallback: string): string {
  if (/<!doctype\s+html|<html[\s>]|<body[\s>]/i.test(cleanedCode)) return 'html';
  if (/createMotionScene/.test(cleanedCode)) return 'threejs';
  if (/renderFrame/.test(cleanedCode)) return 'canvas2d';
  return fallback;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    hasHfToken: Boolean(process.env.HF_TOKEN),
    engines: {
      ai: ['gemini', 'huggingface', 'pollinations', 'custom'],
      tts: ['edge', 'gtranslate', 'gemini'],
    },
  });
});

// Multi-scene storyboard planner: splits any duration (10s, 60s, 600s+) into distinct non-repeating chapters!
app.post('/api/ai/storyboard', async (req, res) => {
  try {
    const prompt = String(req.body?.prompt ?? '').trim();
    const duration = Math.min(3600, Math.max(4, Number(req.body?.duration) || 30));
    const requestedScenes = Math.min(12, Math.max(1, Number(req.body?.sceneCount) || 4));
    const preferredModeRaw = String(req.body?.mode ?? 'canvas2d');
    const isMixed = preferredModeRaw === 'mixed';
    const preferredMode =
      preferredModeRaw === 'threejs' || preferredModeRaw === 'html' ? preferredModeRaw : 'canvas2d';
    const styleKey = String(req.body?.style ?? 'bebas').toLowerCase();
    const styleGuide = STYLE_GUIDES[styleKey] || STYLE_GUIDES.bebas;
    const provider = String(req.body?.provider ?? 'gemini');
    const customConfig: CustomAiConfig = req.body?.customConfig || {};
    const assets: AssetInput[] = Array.isArray(req.body?.assets) ? req.body.assets.slice(0, 6) : [];
    const lang = String(req.body?.lang ?? 'id-ID');
    const isEn = lang.toLowerCase().startsWith('en');

    if (!prompt) {
      res.status(400).json({ error: 'Prompt tidak boleh kosong.' });
      return;
    }

    const avgDur = duration / requestedScenes;
    const wordsPerScene = Math.max(8, Math.min(110, Math.round(avgDur * 2.0)));

    const modeDirective = isMixed
      ? 'SELANG-SELING antara "canvas2d" dan "threejs" di tiap babak agar video terasa kaya & dinamis (mis. babak 1 canvas2d, babak 2 threejs, babak 3 canvas2d, dst.).'
      : `Gunakan mode "${preferredMode}" untuk semua babak.`;

    const sys = `Kamu adalah sutradara storyboard & direktur seni motion graphic profesional.
Tugasmu adalah memecah video berdurasi ${duration} detik menjadi TEPAT ${requestedScenes} BABAK/SCENE yang BERBEDA TOTAL secara visual, warna, sudut kamera, layout teks, dan objek utama!
DILARANG membuat babak yang tampak seperti template yang cuma diganti judul.
Setiap babak wajib punya alur cerita progresif: pembuka visual memukau -> konteks/skala -> mekanisme/detail close-up -> fakta/klimaks dramatis -> penutup ikonik.
Balas HANYA JSON valid dengan keys:
- "title": judul keseluruhan video
- "musicPreset": "cinematic" | "tech" | "ambient" | "energetic" | "minimal"
- "scenes": array berisi tepat ${requestedScenes} objek, tiap objek:
  {
    "title": "Judul babak singkat",
    "mode": "${isMixed ? 'canvas2d atau threejs' : preferredMode}",
    "visualPrompt": "Deskripsi visual LENGKAP & BERBEDA: sebutkan (1) subjek hero & aksinya, (2) palet warna unik babak ini, (3) sudut & gerakan kamera (pan/dolly/zoom/orbit/macro/wide), (4) arsitektur layout teks (asymmetric-left / editorial-lower-third / kinetic-hero / top-corner-tag / split-callout / minimal-bottom)",
    "narration": "Naskah voiceover natural ${isEn ? 'Bahasa Inggris' : 'Bahasa Indonesia'} sekitar ${wordsPerScene} kata yang tepat menjelaskan babak ini",
    "durationRatio": angka relatif durasi (mis. 1.0)
  }`;

    const assetLine = assets.length > 0
      ? `Gambar unggahan user yang perlu dimasukkan ke babak yang relevan: ${assets.map((a) => `${a.id} (${a.name})`).join(', ')}`
      : '';

    const userText = [
      `Topik / permintaan user: ${prompt}`,
      `Durasi total: ${duration} detik (${requestedScenes} babak unik, rata-rata ~${avgDur.toFixed(1)} detik/babak)`,
      `Gaya visual: ${styleKey.toUpperCase()} — ${styleGuide}`,
      `Aturan mode: ${modeDirective}`,
      assetLine,
    ]
      .filter(Boolean)
      .join('\n\n');

    const { rawText, providerUsed } = await runAiPrompt({
      provider,
      customConfig,
      systemPrompt: sys,
      userText,
      assets,
    });

    const parsed = extractJsonObject(rawText);
    const rawScenes = Array.isArray(parsed.scenes) ? parsed.scenes : [];
    if (rawScenes.length === 0) {
      throw new Error('AI gagal menyusun daftar babak storyboard.');
    }

    const ratios = rawScenes.map((s) => Math.max(0.4, Number((s as Record<string, unknown>).durationRatio) || 1));
    const ratioSum = ratios.reduce((a, b) => a + b, 0);
    let cursor = 0;
    const scenes = rawScenes.map((item, idx) => {
      const obj = item as Record<string, unknown>;
      const isLast = idx === rawScenes.length - 1;
      const segDur = isLast ? duration - cursor : (duration * ratios[idx]) / ratioSum;
      const startTime = Number(cursor.toFixed(2));
      const endTime = Number((isLast ? duration : cursor + segDur).toFixed(2));
      cursor = endTime;
      const rawMode = String(obj.mode || (isMixed ? (idx % 2 === 1 ? 'threejs' : 'canvas2d') : preferredMode));
      const parsedMode = rawMode === 'threejs' || rawMode === 'html' ? rawMode : 'canvas2d';
      const sceneMode = isMixed ? parsedMode : preferredMode;
      return {
        id: `scene-${idx + 1}-${Date.now().toString(36).slice(-4)}`,
        title: String(obj.title || `Babak ${idx + 1}`),
        visualPrompt: String(obj.visualPrompt || prompt),
        narration: String(obj.narration || ''),
        startTime,
        endTime,
        mode: sceneMode,
      };
    });

    const musicRaw = String(parsed.musicPreset ?? 'cinematic').toLowerCase();
    const validMusic = ['cinematic', 'tech', 'ambient', 'energetic', 'minimal'].includes(musicRaw)
      ? musicRaw
      : 'cinematic';

    res.json({
      title: String(parsed.title || 'Proyek Multi-Babak'),
      musicPreset: validMusic,
      scenes,
      providerUsed,
    });
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status || 500;
    const message = err instanceof Error ? err.message : 'Gagal membuat storyboard.';
    console.error('[/api/ai/storyboard] error:', message);
    res.status(status).json({ error: message });
  }
});

// Single-chapter code + editable layers generator (unique non-repeating visual for each chapter!)
app.post('/api/ai/scene', async (req, res) => {
  try {
    const sceneTitle = String(req.body?.sceneTitle ?? 'Babak');
    const visualPrompt = String(req.body?.visualPrompt ?? '').trim();
    const narration = String(req.body?.narration ?? '').trim();
    const overallTopic = String(req.body?.overallTopic ?? '').trim();
    const sceneIndex = Number(req.body?.sceneIndex) || 0;
    const totalScenes = Number(req.body?.totalScenes) || 1;
    const previousTitles: string[] = Array.isArray(req.body?.previousTitles)
      ? req.body.previousTitles.map(String)
      : [];
    const modeRaw = String(req.body?.mode ?? 'canvas2d');
    const mode = modeRaw === 'threejs' || modeRaw === 'html' ? modeRaw : 'canvas2d';
    const styleKey = String(req.body?.style ?? 'kacaurus').toLowerCase();
    const styleGuide = STYLE_GUIDES[styleKey] || STYLE_GUIDES.bebas;
    const duration = Math.min(600, Math.max(2, Number(req.body?.duration) || 10));
    const width = Math.min(3840, Math.max(240, Number(req.body?.width) || 1280));
    const height = Math.min(3840, Math.max(240, Number(req.body?.height) || 720));
    const provider = String(req.body?.provider ?? 'gemini');
    const customConfig: CustomAiConfig = req.body?.customConfig || {};
    const assets: AssetInput[] = Array.isArray(req.body?.assets) ? req.body.assets.slice(0, 6) : [];
    const currentCode = String(req.body?.currentCode ?? '').trim();

    if (!visualPrompt) {
      res.status(400).json({ error: 'Deskripsi visual babak kosong.' });
      return;
    }

    const assetSummary = assets.length > 0
      ? `Gambar unggahan user (masukkan sebagai image layer bila cocok, atau pakai images[id] sebagai tekstur Three.js):\n` +
        assets.map((a) => `- assetId: "${a.id}" ("${a.name}", ${a.width || '?'}x${a.height || '?'}px)`).join('\n')
      : 'Tidak ada gambar unggahan pada babak ini.';

    const hasExplicitLayout = /asymmetric-left|editorial-lower-third|kinetic-hero|top-corner-tag|split-callout|minimal-bottom/i.test(visualPrompt);
    const layoutCycle = [
      'asymmetric-left (judul rata kiri di x: 0.30, visual utama di sisi kanan)',
      'editorial-lower-third (bar editorial vertikal di x: 0.32, y: 0.80, visual penuh layar)',
      'kinetic-hero (judul besar dramatis tanpa kotak di x: 0.5, y: 0.48)',
      'top-corner-tag (pill/label ringkas di x: 0.26, y: 0.16)',
      'minimal-bottom (judul tipis rapi dengan garis bawah di x: 0.5, y: 0.84)',
    ];
    const suggestedLayout = hasExplicitLayout
      ? 'Ikuti layout teks yang sudah disebutkan pada deskripsi visual babak ini (ingat: x adalah titik tengah kotak, bukan tepi kiri!).'
      : layoutCycle[sceneIndex % layoutCycle.length];

    const userText = [
      `PERMINTAAN ASLI USER (WAJIB DIPATUHI!): "${overallTopic || sceneTitle}"`,
      `Babak ${sceneIndex + 1} dari ${totalScenes}: "${sceneTitle}"`,
      previousTitles.length > 0
        ? `Babak sebelumnya (bedakan palet, sudut & objek fokus agar tidak mengulang): ${previousTitles.join(' → ')}`
        : '',
      `Mode render wajib: ${mode}`,
      `Gaya visual wajib: ${styleKey.toUpperCase()} — ${styleGuide}`,
      `Panduan layout teks: ${suggestedLayout}`,
      `Resolusi: ${width}x${height} px`,
      `Durasi LOKAL babak ini: ${duration} detik (t berjalan dari 0 sampai ${duration})`,
      `Narasi babak ini (ringkas jadi judul pendek maks 5 kata pada layers): "${narration}"`,
      assetSummary,
      currentCode
        ? `Kode babak saat ini (revisi sesuai permintaan):\n\`\`\`js\n${currentCode.slice(0, 10000)}\n\`\`\``
        : '',
      `Deskripsi visual spesifik babak ini: ${visualPrompt}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const { rawText, providerUsed } = await runAiPrompt({
      provider,
      customConfig,
      systemPrompt: MOTION_SYSTEM_INSTRUCTION,
      userText,
      assets,
    });

    if (!rawText) {
      res.status(502).json({ error: 'Model AI mengembalikan respons kosong.' });
      return;
    }

    const parsed = extractJsonObject(rawText);
    const cleanedCode = String(parsed.code ?? '')
      .replace(/^```(?:js|javascript|html)?\s*/i, '')
      .replace(/```\s*$/, '')
      .trim();

    if (!cleanedCode) {
      res.status(502).json({ error: 'Kode hasil AI kosong untuk babak ini.' });
      return;
    }

    const layers = sanitizeLayers(parsed.layers, duration);
    const detectedMode = detectActualMode(cleanedCode, mode);

    res.json({
      title: String(parsed.title ?? sceneTitle),
      summary: String(parsed.summary ?? `Babak ${sceneIndex + 1} selesai dibuat.`),
      code: cleanedCode,
      layers,
      narrationSuggestion: String(parsed.narrationSuggestion || narration),
      mode: detectedMode,
      providerUsed,
    });
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status || 500;
    const message = err instanceof Error ? err.message : 'Gagal membuat kode babak.';
    console.error('[/api/ai/scene] error:', message);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/generate', async (req, res) => {
  try {
    const prompt = String(req.body?.prompt ?? '').trim();
    const currentCode = String(req.body?.currentCode ?? '').trim();
    const currentLayers = Array.isArray(req.body?.currentLayers) ? req.body.currentLayers : [];
    const modeRaw = String(req.body?.mode ?? 'canvas2d');
    const mode = modeRaw === 'threejs' || modeRaw === 'html' ? modeRaw : 'canvas2d';
    const providerRaw = String(req.body?.provider ?? 'gemini');
    const provider =
      providerRaw === 'pollinations' ||
      providerRaw === 'custom' ||
      providerRaw === 'huggingface'
        ? providerRaw
        : 'gemini';
    const customConfig: CustomAiConfig = req.body?.customConfig || {};
    const styleKey = String(req.body?.style ?? 'bebas').toLowerCase();
    const styleGuide = STYLE_GUIDES[styleKey] || STYLE_GUIDES.bebas;
    const duration = Math.min(3600, Math.max(2, Number(req.body?.duration) || 8));
    const width = Math.min(3840, Math.max(240, Number(req.body?.width) || 1280));
    const height = Math.min(3840, Math.max(240, Number(req.body?.height) || 720));
    const history: ChatTurn[] = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
    const assets: AssetInput[] = Array.isArray(req.body?.assets) ? req.body.assets.slice(0, 6) : [];

    if (!prompt) {
      res.status(400).json({ error: 'Prompt tidak boleh kosong.' });
      return;
    }

    const historyText = history
      .map((turn) => `${turn.role === 'user' ? 'User' : 'Asisten'}: ${String(turn.content).slice(0, 450)}`)
      .join('\n');

    const assetSummary = assets.length > 0
      ? `Daftar gambar unggahan user (WAJIB dimasukkan ke array "layers" sebagai type: "image" dengan assetId sesuai id di bawah):\n` +
        assets
          .map(
            (a) =>
              `- assetId: "${a.id}" (nama: "${a.name}", ukuran: ${a.width || '?'}x${a.height || '?'} px)`,
          )
          .join('\n')
      : 'Tidak ada gambar baru dilampirkan pada permintaan ini.';

    const userText = [
      `Mode render latar: ${mode}`,
      `Gaya visual: ${styleKey.toUpperCase()} — ${styleGuide}`,
      `Resolusi: ${width}x${height} px`,
      `Durasi total: ${duration} detik`,
      assetSummary,
      currentLayers.length > 0
        ? `Layer saat ini (pertahankan/ubah/tambah sesuai permintaan user):\n${JSON.stringify(currentLayers.slice(0, 18))}`
        : '',
      historyText ? `Konteks percakapan:\n${historyText}` : '',
      currentCode
        ? `Kode latar saat ini:\n\`\`\`js\n${currentCode.slice(0, 14000)}\n\`\`\``
        : 'Belum ada kode awal. Buat animasi baru lengkap.',
      `Permintaan user: ${prompt}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const { rawText, providerUsed } = await runAiPrompt({
      provider,
      customConfig,
      systemPrompt: MOTION_SYSTEM_INSTRUCTION,
      userText,
      assets,
    });

    if (!rawText) {
      res.status(502).json({ error: 'Model AI mengembalikan respons kosong. Silakan coba lagi.' });
      return;
    }

    const parsed = extractJsonObject(rawText);
    const cleanedCode = String(parsed.code ?? '')
      .replace(/^```(?:js|javascript|html)?\s*/i, '')
      .replace(/```\s*$/, '')
      .trim();

    if (!cleanedCode) {
      res.status(502).json({ error: 'Kode hasil AI kosong. Coba tulis prompt yang lebih spesifik.' });
      return;
    }

    const layers = sanitizeLayers(parsed.layers, duration);
    const musicRaw = String(parsed.musicPreset ?? 'cinematic').toLowerCase();
    const validMusic = ['cinematic', 'tech', 'ambient', 'energetic', 'minimal'].includes(musicRaw)
      ? musicRaw
      : 'cinematic';

    const detectedMode = detectActualMode(cleanedCode, mode);

    res.json({
      title: String(parsed.title ?? 'Animasi Baru'),
      summary: String(parsed.summary ?? 'Animasi berhasil dibuat dan seluruh teks/gambar siap diedit satu per satu.'),
      code: cleanedCode,
      layers,
      narrationSuggestion: String(parsed.narrationSuggestion ?? ''),
      musicPreset: validMusic,
      mode: detectedMode,
      providerUsed,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menghubungi model AI.';
    console.error('[/api/ai/generate] error:', message);
    res.status(500).json({ error: message });
  }
});

app.post('/api/ai/script', async (req, res) => {
  try {
    const title = String(req.body?.title ?? 'Motion Graphic');
    const code = String(req.body?.code ?? '').slice(0, 6000);
    const duration = Math.min(3600, Math.max(2, Number(req.body?.duration) || 8));
    const lang = String(req.body?.lang ?? 'id-ID');
    const provider = String(req.body?.provider ?? 'gemini');
    const isEn = lang.toLowerCase().startsWith('en');
    const wordBudget = Math.min(750, Math.max(8, Math.round(duration * 2.1)));

    const instruction = isEn
      ? `Write a punchy voiceover narration script (about ${wordBudget} words, fitting ${duration} seconds) for a motion graphic titled "${title}". Return ONLY the spoken narration text, no quotes or stage directions.`
      : `Tulis naskah narasi voiceover yang tegas, natural, dan mengalir (sekitar ${wordBudget} kata, pas untuk durasi ${duration} detik) untuk motion graphic berjudul "${title}". Kembalikan HANYA teks yang diucapkan tanpa tanda kutip atau petunjuk panggung.`;

    if (provider === 'pollinations' || !process.env.GEMINI_API_KEY) {
      const r = await fetch(
        `https://text.pollinations.ai/${encodeURIComponent(instruction)}`,
        { signal: AbortSignal.timeout(25000) },
      );
      if (!r.ok) throw new Error('Pollinations script gagal.');
      const script = (await r.text()).trim();
      res.json({ script });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: `${instruction}\n\nCuplikan kode:\n${code}`,
      store: false,
    });

    const script = interaction.output_text?.trim() ?? '';
    res.json({ script });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal membuat naskah narasi.';
    console.error('[/api/ai/script] error:', message);
    res.status(500).json({ error: message });
  }
});

async function synthesizeWithEdge(text: string, voice: string): Promise<Buffer> {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(text);
  const chunks: Buffer[] = [];
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Edge TTS timeout setelah 25 detik.'));
    }, 25000);
    audioStream.on('data', (chunk: Buffer) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    audioStream.on('end', () => {
      clearTimeout(timer);
      resolve();
    });
    audioStream.on('error', (err: Error) => {
      clearTimeout(timer);
      reject(err);
    });
  });
  return Buffer.concat(chunks);
}

function splitTextForTts(text: string, maxLen = 175): string[] {
  const sentences = text.match(/[^.!?\n]+[.!?\n]*/g) || [text];
  const chunks: string[] = [];
  let current = '';
  for (const raw of sentences) {
    const s = raw.trim();
    if (!s) continue;
    if ((current + ' ' + s).trim().length <= maxLen) {
      current = (current + ' ' + s).trim();
    } else {
      if (current) chunks.push(current);
      if (s.length <= maxLen) {
        current = s;
      } else {
        const words = s.split(' ');
        let piece = '';
        for (const w of words) {
          if ((piece + ' ' + w).trim().length <= maxLen) {
            piece = (piece + ' ' + w).trim();
          } else {
            if (piece) chunks.push(piece);
            piece = w;
          }
        }
        current = piece;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function synthesizeWithGoogleFree(text: string, lang: string): Promise<Buffer> {
  const tl = lang.toLowerCase().startsWith('en') ? 'en' : 'id';
  const chunks = splitTextForTts(text, 175);
  const buffers: Buffer[] = [];
  for (const chunk of chunks) {
    const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunk)}&tl=${tl}&client=tw-ob`;
    const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) {
      throw new Error(`Google Free TTS HTTP ${r.status}`);
    }
    const ab = await r.arrayBuffer();
    buffers.push(Buffer.from(ab));
  }
  return Buffer.concat(buffers);
}

async function synthesizeWithGemini(
  text: string,
  voice: string,
  style: string,
  lang: string,
): Promise<Buffer> {
  const allowedVoices = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];
  const safeVoice = allowedVoices.includes(voice) ? voice : 'Kore';

  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text,
        annotations: [
          {
            type: 'speech_metadata',
            style: style || 'Narator motion graphic modern, jernih, tegas, dan natural',
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: lang || 'id-ID',
          voice: safeVoice,
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('Gemini TTS tidak mengembalikan data audio.');
  }
  return Buffer.from(audio.data, 'base64');
}

app.post('/api/tts', async (req, res) => {
  try {
    const text = String(req.body?.text ?? '').trim();
    const engine = String(req.body?.engine ?? 'edge');
    const voice = String(req.body?.voice ?? 'id-ID-GadisNeural');
    const style = String(req.body?.style ?? '');
    const lang = String(req.body?.lang ?? 'id-ID');

    if (!text) {
      res.status(400).json({ error: 'Teks narasi tidak boleh kosong.' });
      return;
    }
    if (text.length > 5000) {
      res.status(400).json({ error: 'Teks narasi maksimal 5000 karakter per render.' });
      return;
    }

    const edgeVoice = voice.includes('Neural')
      ? voice
      : lang.startsWith('en')
        ? 'en-US-AriaNeural'
        : 'id-ID-GadisNeural';

    if (engine === 'gtranslate') {
      try {
        const mp3Buffer = await synthesizeWithGoogleFree(text, lang);
        res.json({
          engineUsed: 'gtranslate',
          voiceUsed: lang.startsWith('en') ? 'Google EN Free' : 'Google ID Free',
          mimeType: 'audio/mpeg',
          audioBase64: mp3Buffer.toString('base64'),
        });
        return;
      } catch (gErr) {
        console.warn('Google Free TTS gagal, fallback ke Edge Neural:', gErr);
        const mp3Buffer = await synthesizeWithEdge(text, edgeVoice);
        res.json({
          engineUsed: 'edge-fallback',
          voiceUsed: edgeVoice,
          mimeType: 'audio/mpeg',
          audioBase64: mp3Buffer.toString('base64'),
          note: 'Otomatis beralih ke Edge Neural (gratis).',
        });
        return;
      }
    }

    if (engine === 'gemini' && process.env.GEMINI_API_KEY) {
      try {
        const wavBuffer = await synthesizeWithGemini(text, voice, style, lang);
        res.json({
          engineUsed: 'gemini',
          voiceUsed: voice,
          mimeType: 'audio/wav',
          audioBase64: wavBuffer.toString('base64'),
        });
        return;
      } catch (gemErr) {
        console.warn('Gemini TTS gagal, fallback ke Edge Neural gratis:', gemErr);
      }
    }

    // Default / primary free open-source neural engine: msedge-tts -> Google Free fallback
    try {
      const mp3Buffer = await synthesizeWithEdge(text, edgeVoice);
      if (!mp3Buffer.length) throw new Error('Audio kosong dari Edge Neural.');
      res.json({
        engineUsed: 'edge',
        voiceUsed: edgeVoice,
        mimeType: 'audio/mpeg',
        audioBase64: mp3Buffer.toString('base64'),
      });
    } catch (edgeErr) {
      console.warn('Edge TTS gagal, fallback ke Google Free TTS:', edgeErr);
      const mp3Buffer = await synthesizeWithGoogleFree(text, lang);
      res.json({
        engineUsed: 'gtranslate-fallback',
        voiceUsed: lang.startsWith('en') ? 'Google EN Free' : 'Google ID Free',
        mimeType: 'audio/mpeg',
        audioBase64: mp3Buffer.toString('base64'),
        note: 'Otomatis beralih ke Google Free TTS agar suara tetap tersambung.',
      });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal membuat suara narasi.';
    console.error('[/api/tts] error:', message);
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Gerak Studio berjalan di http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
