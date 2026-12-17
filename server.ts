import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatAiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('GEMINI_API_KEY')) {
    return { status: 503, message: 'AI service key is missing. Configure GEMINI_API_KEY in Settings > Secrets.' };
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return { status: 403, message: 'Gemini API key permission denied or invalid. Check Settings > Secrets.' };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return { status: 429, message: 'AI rate limit reached. Please wait a moment and try again.' };
  }
  return { status: 500, message: msg || 'Unexpected AI service error.' };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'educore-smart-sms' });
  });

  // 1. Smart Role-Scoped Executive Briefing & Risk Scan
  app.post('/api/smart/briefing', async (req, res) => {
    try {
      const { role, userName, schoolName, term, scopedSummary } = req.body ?? {};
      if (!role || !scopedSummary) {
        return res.status(400).json({ error: 'Missing role or scopedSummary payload.' });
      }
      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        store: false,
        system_instruction: `You are the EduCore Smart School Intelligence Engine for ${schoolName || 'EduCore Academy'} (${term || 'Term 1'}).
Analyze ONLY the role-scoped operational data provided for user "${userName}" (role: ${role}).
Be factual, concise, and grounded strictly in the numbers and names provided. Do not invent student IDs, scores, or invoices that are not in the data.`,
        input: `Generate a smart role-scoped briefing and risk scan from this live school snapshot:\n${JSON.stringify(scopedSummary)}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: { type: 'string', description: 'One concise executive summary sentence tailored to the user role.' },
              alerts: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    severity: { type: 'string', description: 'critical, warning, or positive' },
                    category: { type: 'string', description: 'Academics, Attendance, Finance, Operations, or Wellbeing' },
                    title: { type: 'string' },
                    detail: { type: 'string' },
                    recommendedAction: { type: 'string' },
                    targetModule: { type: 'string', description: 'Module id: students, attendance, exams, finance, inventory, hr, lms, discipline, health, or notices' },
                  },
                  required: ['severity', 'category', 'title', 'detail', 'recommendedAction', 'targetModule'],
                },
              },
              priorities: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    task: { type: 'string' },
                    impact: { type: 'string' },
                    targetModule: { type: 'string' },
                  },
                  required: ['task', 'impact', 'targetModule'],
                },
              },
            },
            required: ['headline', 'alerts', 'priorities'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      return res.json(JSON.parse(raw));
    } catch (err) {
      const { status, message } = formatAiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 2. Smart Role-Scoped Assistant Chat
  app.post('/api/smart/chat', async (req, res) => {
    try {
      const { role, userName, schoolName, question, history, scopedContext } = req.body ?? {};
      if (!question || !role) {
        return res.status(400).json({ error: 'Missing question or role.' });
      }
      const ai = getAiClient();
      const historyText = Array.isArray(history) && history.length
        ? `\nRecent conversation:\n${history.slice(-6).map((m: { sender: string; text: string }) => `${m.sender}: ${m.text}`).join('\n')}\n`
        : '';

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        store: false,
        system_instruction: `You are the EduCore Smart Assistant for ${schoolName || 'EduCore Academy'}.
Signed-in user: ${userName || 'User'} (Role: ${role}).
Strict RBAC rule: Answer ONLY using the scoped data provided below. If the user asks for records outside their role scope, politely explain that access is restricted to their ${role} permissions.
Keep answers concise, clear, and actionable with clean bullet points when listing items.`,
        input: `Scoped School Data:\n${JSON.stringify(scopedContext || {})}${historyText}\nUser Question: ${question}`,
      });

      return res.json({ answer: interaction.output_text?.trim() || 'No response generated.' });
    } catch (err) {
      const { status, message } = formatAiError(err);
      return res.status(status).json({ error: message });
    }
  });

  // 3. Smart Drafting & Generators (Notices, LMS Assignments, Study Plans, Fee Reminders)
  app.post('/api/smart/draft', async (req, res) => {
    try {
      const { mode, payload } = req.body ?? {};
      if (!mode) {
        return res.status(400).json({ error: 'Missing draft mode.' });
      }
      const ai = getAiClient();

      if (mode === 'notice') {
        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          store: false,
          system_instruction: 'Draft a clear, professional school notice board announcement. Keep the body concise (2-4 sentences).',
          input: `School: ${payload?.schoolName || 'EduCore Academy'}\nTopic/Prompt: ${payload?.prompt || 'General school update'}\nTarget Audience: ${payload?.audience || 'All'}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                category: { type: 'string', description: 'Academic, Urgent, or Events' },
                audience: { type: 'string', description: 'All, Parents, Students, or Staff' },
                body: { type: 'string' },
              },
              required: ['title', 'category', 'audience', 'body'],
            },
          },
        });
        return res.json(JSON.parse(interaction.output_text?.trim() || '{}'));
      }

      if (mode === 'assignment') {
        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          store: false,
          system_instruction: 'Generate a practical, classroom-ready homework assignment with clear student instructions and grading criteria.',
          input: `Subject: ${payload?.subject || 'Mathematics'}\nClass: ${payload?.className || 'Class 10A'}\nTopic: ${payload?.topic || 'Core concepts review'}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                subject: { type: 'string' },
                maxMarks: { type: 'number' },
                instructions: { type: 'string' },
              },
              required: ['title', 'subject', 'maxMarks', 'instructions'],
            },
          },
        });
        return res.json(JSON.parse(interaction.output_text?.trim() || '{}'));
      }

      if (mode === 'student_plan') {
        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          store: false,
          system_instruction: 'Create a constructive, encouraging teacher report card remark and a concrete 2-week study focus plan grounded in the student scores.',
          input: `Student: ${payload?.studentName}\nClass: ${payload?.className}\nGrades: ${JSON.stringify(payload?.grades || {})}\nAttendance Summary: ${payload?.attendanceNote || 'Normal'}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                teacherRemark: { type: 'string' },
                strengths: { type: 'array', items: { type: 'string' } },
                focusAreas: { type: 'array', items: { type: 'string' } },
                weeklyPlan: { type: 'array', items: { type: 'string' } },
              },
              required: ['teacherRemark', 'strengths', 'focusAreas', 'weeklyPlan'],
            },
          },
        });
        return res.json(JSON.parse(interaction.output_text?.trim() || '{}'));
      }

      if (mode === 'fee_reminder') {
        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          store: false,
          system_instruction: 'Write a polite, clear, professional school fee reminder message for a parent/guardian referencing the exact balance and due date.',
          input: `School: ${payload?.schoolName}\nInvoice: ${payload?.invoiceId}\nTitle: ${payload?.title}\nStudent: ${payload?.studentName}\nGuardian: ${payload?.guardian}\nBalance Due: ${payload?.balance}\nDue Date: ${payload?.dueDate}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                subject: { type: 'string' },
                message: { type: 'string' },
              },
              required: ['subject', 'message'],
            },
          },
        });
        return res.json(JSON.parse(interaction.output_text?.trim() || '{}'));
      }

      return res.status(400).json({ error: `Unsupported draft mode: ${mode}` });
    } catch (err) {
      const { status, message } = formatAiError(err);
      return res.status(status).json({ error: message });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduCore Smart SMS running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
