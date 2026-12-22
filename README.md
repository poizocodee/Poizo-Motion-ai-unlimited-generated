# 🎬 Poizo Motion AI — Gerak Studio

Studio motion graphic berbasis kode di browser. Tulis prompt, AI membuat animasinya (Canvas 2D, Three.js, atau HTML), lalu edit layer, tambahkan narasi dan musik, dan ekspor jadi video.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-3D-000000?logo=threedotjs&logoColor=white)

## ✨ Fitur

- **Asisten AI**: membuat animasi dari prompt, atau merevisi animasi yang sudah ada.
- **Storyboard multi-babak**: memecah video panjang menjadi hingga 12 adegan.
- **3 mode render**: Canvas 2D, Three.js, dan HTML (serta campuran Canvas 2D + Three.js untuk storyboard).
- **12 gaya visual**: Otomatis, Ilustrasi Sains, Kinetic Type, Sinematik, Keynote Produk, Infografis, Synthwave Neon, Blueprint Teknis, Pop-Art Komik, Organik Alam, Swiss Editorial, dan Fast-Cut Reels.
- **Editor layer**: teks, gambar, dan bentuk bisa diedit satu per satu, lengkap dengan undo/redo.
- **Editor kode**: ubah kode animasi secara langsung.
- **Galeri preset**: contoh animasi siap pakai.
- **Audio**: narasi text-to-speech (Edge, Google Translate, Gemini), musik prosedural, SFX, dan unggah audio sendiri.
- **Rasio**: 16:9, 9:16, 1:1, 4:5, 21:9, dan ukuran kustom.
- **Ekspor video**: MP4 (H.264) lewat WebCodecs, dengan cadangan MediaRecorder (bisa menghasilkan WebM).

## 🚀 Instalasi

**Kebutuhan:** Node.js 22.18 atau lebih baru.

```bash
git clone https://github.com/poizocodee/Poizo-Motion-ai-unlimited-generated.git
cd Poizo-Motion-ai-unlimited-generated
npm install --legacy-peer-deps
npm run dev
```

Buka `http://localhost:3000`.

> `--legacy-peer-deps` diperlukan karena versi `esbuild` di proyek ini bentrok dengan peer dependency Vite 8.

## ⚙️ Konfigurasi

API key tidak wajib. Untuk memakai Gemini atau Hugging Face, buat file `.env` di root proyek:

```env
GEMINI_API_KEY=isi_api_key_kamu
HF_TOKEN=isi_token_huggingface
PORT=3000
```

Semua variabel bersifat opsional. Hapus baris yang tidak dipakai, jangan biarkan berisi teks contoh. Jangan commit file `.env`.

## 🤖 Provider AI

| Provider | Kebutuhan | Catatan |
|---|---|---|
| Otomatis (bawaan) | Tanpa key | Memakai Gemini jika `GEMINI_API_KEY` ada. Jika tidak ada atau gagal, beralih ke Pollinations. |
| Pollinations | Tanpa key | Gratis, tetapi dibatasi (sekitar 1 permintaan per 45 detik). |
| Hugging Face Router | Token `hf_...` | Qwen, DeepSeek, Llama, atau Mistral. |
| Custom URL | Endpoint OpenAI-compatible | Ollama, OpenRouter, Groq, dan sejenisnya. Gunakan URL lengkap, misalnya `http://localhost:11434/v1/chat/completions`. |

Layanan gratis pihak ketiga memiliki batas pemakaian dan bisa berubah atau berhenti sewaktu-waktu.

## 📦 Production

Linux / macOS:

```bash
npm run build
NODE_ENV=production npm start
```

Windows (PowerShell):

```powershell
npm run build
$env:NODE_ENV="production"; npm start
```

Aplikasi membutuhkan server Node.js, jadi **tidak bisa di-hosting sebagai situs statis** (misalnya GitHub Pages).

> ⚠️ Endpoint API belum memiliki autentikasi maupun rate limit, dan opsi Custom URL membuat server mengakses alamat yang dikirim pengguna. Tambahkan pengamanan sebelum dibuka untuk publik.

## ⌨️ Pintasan Keyboard

| Tombol | Fungsi |
|---|---|
| `Space` | Putar / jeda |
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Y` | Redo |
| `Delete` / `Backspace` | Hapus layer terpilih |
| Tombol panah | Geser layer terpilih |
| `Esc` | Batal pilih |

## 🗂️ Struktur Proyek

```
├── server.ts            # Server Express: API AI & text-to-speech
├── index.html
├── vite.config.ts
└── src/
    ├── App.tsx          # Komponen utama
    ├── components/      # Panel editor, preview, ekspor
    ├── data/presets.ts  # Preset animasi
    ├── lib/             # Compiler adegan, renderer, audio, ekspor MP4
    └── types/studio.ts  # Tipe data
```

## 🔌 API

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/health` | Status server |
| POST | `/api/ai/generate` | Membuat atau merevisi animasi |
| POST | `/api/ai/storyboard` | Menyusun babak video |
| POST | `/api/ai/scene` | Membuat kode satu babak |
| POST | `/api/ai/script` | Membuat naskah narasi |
| POST | `/api/tts` | Mengubah teks menjadi suara |
