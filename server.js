require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Ensure folders exist ───
const RECORDINGS_DIR = path.join(__dirname, 'recordings');
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(RECORDINGS_DIR)) fs.mkdirSync(RECORDINGS_DIR);
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

const CSV_PATH = path.join(DATA_DIR, 'feedbacks.csv');

// ─── Init CSV if it doesn't exist ───
if (!fs.existsSync(CSV_PATH)) {
  const header = 'id,data_hora,arquivo_audio,duracao_segundos,transcricao,status,sentimento,categoria\n';
  fs.writeFileSync(CSV_PATH, header, 'utf8');
  console.log('📊 Planilha criada: data/feedbacks.csv');
}

// ─── OpenAI client ───
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// ─── Multer config for audio upload ───
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, RECORDINGS_DIR),
  filename: (req, file, cb) => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const ext = file.originalname.split('.').pop() || 'webm';
    cb(null, `feedback_${timestamp}.${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB max (Whisper limit)
});

// ─── Middleware ───
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); // Serve index.html

// ─── Helper: escape CSV field ───
function escapeCSV(value) {
  const str = String(value || '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// ─── Helper: generate unique ID ───
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// ─── POST /api/feedback ───
app.post('/api/feedback', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Nenhum arquivo de áudio enviado.' });
    }

    const filePath = req.file.path;
    const fileName = req.file.filename;
    const duration = req.body.duration || '0';
    const id = generateId();
    const dataHora = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

    console.log(`\n🎙️  Novo feedback recebido: ${fileName}`);
    console.log(`   Duração: ${duration}s`);

    // ─── Skip AI processing for now, save directly ───
    const transcricao = '[transcrição em processamento]';
    const sentimento = '';
    const categoria = '';

    console.log('   ⚡ Processamento rápido (sem IA)');

    // ─── Append to CSV ───
    const row = [
      id,
      dataHora,
      fileName,
      duration,
      escapeCSV(transcricao),
      'novo',
      sentimento,
      categoria,
    ].join(',') + '\n';

    fs.appendFileSync(CSV_PATH, row, 'utf8');
    console.log('   📊 Salvo na planilha.\n');

    res.json({
      success: true,
      id,
      transcricao,
      sentimento,
      categoria,
    });

  } catch (err) {
    console.error('Erro ao processar feedback:', err);
    res.status(500).json({ error: 'Erro ao processar o feedback.' });
  }
});

// ─── GET /api/feedbacks - List all feedbacks ───
app.get('/api/feedbacks', (req, res) => {
  try {
    const content = fs.readFileSync(CSV_PATH, 'utf8');
    const lines = content.trim().split('\n');
    const headers = lines[0].split(',');

    const feedbacks = lines.slice(1).map(line => {
      // Simple CSV parse (handles quoted fields)
      const values = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (char === ',' && !inQuotes) {
          values.push(current);
          current = '';
        } else {
          current += char;
        }
      }
      values.push(current);

      const obj = {};
      headers.forEach((h, i) => obj[h] = values[i] || '');
      return obj;
    });

    res.json(feedbacks);
  } catch (err) {
    res.json([]);
  }
});

// ─── GET /api/feedbacks/csv - Download CSV ───
app.get('/api/feedbacks/csv', (req, res) => {
  res.download(CSV_PATH, 'feedbacks.csv');
});

// ─── POST /api/test - Test endpoint ───
app.post('/api/test', (req, res) => {
  console.log('📋 Endpoint de teste acessado');
  res.json({ success: true, message: 'Teste funcionando' });
});

// ─── Start server ───
app.listen(PORT, () => {
  console.log(`\n🚀 Servidor rodando em http://localhost:${PORT}`);
  console.log(`📊 Planilha de feedbacks: ${CSV_PATH}`);
  console.log(`🎙️  Gravações salvas em: ${RECORDINGS_DIR}`);
  if (!process.env.OPENAI_API_KEY) {
    console.log('\n⚠️  OPENAI_API_KEY não encontrada no .env');
    console.log('   Os áudios serão salvos mas não transcritos.');
    console.log('   Crie um arquivo .env com: OPENAI_API_KEY=sk-...\n');
  }
  console.log('');
});
