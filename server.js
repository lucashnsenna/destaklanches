require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
const PORT = process.env.PORT || 3000;

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'destak_lanches',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
});

function parseJsonField(val, fallback) {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

async function verifyAdminPass(password) {
  const [rows] = await pool.query(
    'SELECT config_value FROM app_config WHERE config_key = ?',
    ['admin_pass']
  );
  const currentPass = rows[0]?.config_value || '1234';
  return String(password || '') === currentPass;
}

app.get('/api/bootstrap', async (req, res) => {
  try {
    const [[itemsRows], [stateRows]] = await Promise.all([
      pool.query(
        'SELECT id, question, sort_order FROM checklist_items WHERE active = 1 ORDER BY sort_order ASC, id ASC'
      ),
      pool.query('SELECT state_key, payload, updated_at FROM live_state'),
    ]);

    const stateMap = {};
    stateRows.forEach((r) => {
      stateMap[r.state_key] = parseJsonField(r.payload, {});
    });

    res.json({
      questions: itemsRows,
      schedule: stateMap.schedule || {},
      operations: stateMap.operations || {},
    });
  } catch (err) {
    console.error('Erro em /api/bootstrap:', err);
    res.status(500).json({ error: 'Erro ao carregar dados do MySQL.' });
  }
});

app.post('/api/auth/verify', async (req, res) => {
  try {
    const ok = await verifyAdminPass(req.body.password);
    if (!ok) return res.status(401).json({ error: 'Senha incorreta.' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao verificar senha.' });
  }
});

app.post('/api/auth/change-password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const ok = await verifyAdminPass(currentPassword);
    if (!ok) return res.status(401).json({ error: 'A senha antiga está incorreta.' });
    if (!newPassword || !String(newPassword).trim()) {
      return res.status(400).json({ error: 'Digite uma nova senha válida.' });
    }

    await pool.query(
      `INSERT INTO app_config (config_key, config_value)
       VALUES ('admin_pass', ?)
       ON DUPLICATE KEY UPDATE config_value = VALUES(config_value)`,
      [String(newPassword).trim()]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao alterar senha.' });
  }
});

app.put('/api/state/:key', async (req, res) => {
  try {
    const { key } = req.params;
    if (!['schedule', 'operations'].includes(key)) {
      return res.status(400).json({ error: 'Chave inválida.' });
    }

    if (key === 'schedule') {
      const ok = await verifyAdminPass(req.body.password);
      if (!ok) return res.status(401).json({ error: 'Senha necessária para alterar a escala.' });
    }

    const jsonString = JSON.stringify(req.body.payload || {});
    await pool.query(
      `INSERT INTO live_state (state_key, payload)
       VALUES (?, CAST(? AS JSON))
       ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = CURRENT_TIMESTAMP`,
      [key, jsonString]
    );

    res.json({ ok: true });
  } catch (err) {
    console.error('Erro ao salvar estado:', err);
    res.status(500).json({ error: 'Erro ao salvar alterações no MySQL.' });
  }
});

app.post('/api/checklist-items', async (req, res) => {
  try {
    const { password, question } = req.body;
    const ok = await verifyAdminPass(password);
    if (!ok) return res.status(401).json({ error: 'Senha de administrador incorreta.' });

    const cleanQuestion = String(question || '').trim();
    if (!cleanQuestion) return res.status(400).json({ error: 'Informe o texto do item.' });

    const [maxRows] = await pool.query(
      'SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_ord FROM checklist_items'
    );
    const nextOrd = maxRows[0].next_ord;

    const [result] = await pool.query(
      'INSERT INTO checklist_items (question, sort_order) VALUES (?, ?)',
      [cleanQuestion, nextOrd]
    );

    res.status(201).json({
      id: result.insertId,
      question: cleanQuestion,
      sort_order: nextOrd,
    });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao adicionar item no checklist.' });
  }
});

app.delete('/api/checklist-items/:id', async (req, res) => {
  try {
    const { password } = req.body;
    const ok = await verifyAdminPass(password);
    if (!ok) return res.status(401).json({ error: 'Senha de administrador incorreta.' });

    await pool.query('UPDATE checklist_items SET active = 0 WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao remover item do checklist.' });
  }
});

app.post('/api/reports', async (req, res) => {
  try {
    const { reportType, responsibleName, summaryTitle, reportText, payload } = req.body;
    if (!reportType || !responsibleName || !reportText) {
      return res.status(400).json({ error: 'Dados incompletos do relatório.' });
    }

    const [result] = await pool.query(
      `INSERT INTO reports_history (report_type, responsible_name, summary_title, report_text, payload)
       VALUES (?, ?, ?, ?, CAST(? AS JSON))`,
      [
        reportType,
        String(responsibleName).trim(),
        summaryTitle || reportType.toUpperCase(),
        reportText,
        JSON.stringify(payload || {}),
      ]
    );

    res.status(201).json({ id: result.insertId });
  } catch (err) {
    console.error('Erro ao gravar histórico:', err);
    res.status(500).json({ error: 'Erro ao salvar relatório no MySQL.' });
  }
});

app.get('/api/reports', async (req, res) => {
  try {
    const { type, from, to } = req.query;
    const conditions = [];
    const params = [];

    if (type && type !== 'todos') {
      conditions.push('report_type = ?');
      params.push(type);
    }
    if (from) {
      conditions.push('created_at >= ?');
      params.push(`${from} 00:00:00`);
    }
    if (to) {
      conditions.push('created_at <= ?');
      params.push(`${to} 23:59:59`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT id, report_type, responsible_name, summary_title, report_text, payload, created_at
      FROM reports_history
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT 100
    `;

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error('Erro ao buscar histórico:', err);
    res.status(500).json({ error: 'Erro ao buscar relatórios no MySQL.' });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor Destak Lanches (MySQL) rodando em http://localhost:${PORT}`);
});