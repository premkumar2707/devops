const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const apiHandler = require('./api/index.js');
const { spawn } = require('child_process');

const PORT = 3000;

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;

  // 1. Python Serverless Route: /api/ai/*
  if (pathname.startsWith('/api/ai/')) {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      const pythonProcess = spawn('python3', ['-c', `
import json, sys
from api.ai_engine import AIIntelligence

path = "${pathname}"
body_raw = sys.stdin.read()
data = json.loads(body_raw) if body_raw else {}

if 'generate' in path:
    text = data.get('text_content', '')
    topic = data.get('topic', 'Core Syllabus')
    count = int(data.get('count', 2))
    questions = AIIntelligence.generate_questions(text, topic, count)
    print(json.dumps({'status': 'success', 'questions': questions, 'engine': 'Python Serverless (Vercel)'}))
elif 'duplicate' in path:
    q1 = data.get('question_text', '')
    corpus = data.get('corpus', [])
    max_sim = 0.0
    matched = None
    for q2 in corpus:
        sim = AIIntelligence.tfidf_sim(q1, q2)
        if sim > max_sim:
            max_sim = sim
            matched = q2
    print(json.dumps({'is_duplicate': max_sim >= 0.75, 'similarity_score': round(max_sim, 3), 'matched_question': matched}))
else:
    print(json.dumps({'status': 'Python Serverless Active'}))
`]);
      pythonProcess.stdin.write(body);
      pythonProcess.stdin.end();

      let output = '';
      pythonProcess.stdout.on('data', data => { output += data.toString(); });
      pythonProcess.on('close', () => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.end(output.trim() || JSON.stringify({ error: 'Python process execution error' }));
      });
    });
    return;
  }

  // 2. JavaScript Node Serverless Route: /api
  if (pathname === '/api') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        req.body = body ? JSON.parse(body) : {};
      } catch (e) {
        req.body = {};
      }
      req.query = parsed.query;
      res.status = (code) => {
        res.statusCode = code;
        return {
          json: (data) => {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(data));
          },
          end: () => res.end()
        };
      };
      res.json = (data) => {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(data));
      };
      apiHandler(req, res);
    });
    return;
  }

  // 3. Static Public Assets
  let filePath = path.join(__dirname, 'public', pathname === '/' ? 'index.html' : pathname);
  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.svg': 'image/svg+xml'
  };

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.statusCode = 404;
      res.end('Not Found');
    } else {
      res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'text/plain' });
      res.end(content, 'utf-8');
    }
  });
});

server.listen(PORT, () => {
  console.log(`EXAMNEXUS Vercel Dev Server running on http://localhost:${PORT}`);
});
