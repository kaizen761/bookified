import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import Busboy from 'busboy';
import * as pdf from 'pdf-parse';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON parsing for API requests
  app.use(express.json({ limit: '50mb' }));

  // API Endpoint: Parse PDF
  app.post('/api/parse-pdf', (req, res) => {
    const busboy = Busboy({ headers: req.headers });
    let buffers: Buffer[] = [];

    busboy.on('file', (name, file, info) => {
      file.on('data', (data) => {
        buffers.push(data);
      });
    });

    busboy.on('finish', async () => {
      try {
        const fullBuffer = Buffer.concat(buffers);
        // Workaround for potential default export issue in ESM
        const parsePdf = (pdf as any).default || pdf;
        const data = await parsePdf(fullBuffer);
        
        // Return extracted text and basic metadata
        res.json({
          text: data.text,
          info: data.info,
          metadata: data.metadata,
          numpages: data.numpages
        });
      } catch (error: any) {
        console.error('PDF Parse Error:', error);
        res.status(500).json({ error: 'Failed to parse PDF: ' + error.message });
      }
    });

    req.pipe(busboy);
  });

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
