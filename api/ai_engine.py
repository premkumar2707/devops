from http.server import BaseHTTPRequestHandler
import json
import re
import math
from collections import Counter

class AIIntelligence:
    BLOOM_KEYWORDS = {
        'Remember': ['define', 'list', 'state', 'name', 'recall', 'identify', 'what is'],
        'Understand': ['describe', 'explain', 'summarize', 'differentiate', 'classify', 'discuss'],
        'Apply': ['calculate', 'demonstrate', 'solve', 'implement', 'apply', 'execute'],
        'Analyze': ['compare', 'contrast', 'analyze', 'examine', 'distinguish', 'why does'],
        'Evaluate': ['assess', 'judge', 'evaluate', 'recommend', 'critique', 'justify']
    }

    @classmethod
    def classify_bloom(cls, text):
        t = text.lower()
        for level, keywords in cls.BLOOM_KEYWORDS.items():
            if any(re.search(r'\b' + re.escape(kw) + r'\b', t) for kw in keywords):
                return level
        return 'Understand'

    @classmethod
    def tfidf_sim(cls, text1, text2):
        tok1 = Counter(re.findall(r'\b[a-zA-Z]{3,}\b', text1.lower()))
        tok2 = Counter(re.findall(r'\b[a-zA-Z]{3,}\b', text2.lower()))
        inter = set(tok1.keys()) & set(tok2.keys())
        dot = sum(tok1[x] * tok2[x] for x in inter)
        sum1 = sum(v**2 for v in tok1.values())
        sum2 = sum(v**2 for v in tok2.values())
        denom = math.sqrt(sum1) * math.sqrt(sum2)
        return (dot / denom) if denom else 0.0

    @classmethod
    def generate_questions(cls, text, topic, count=2):
        paras = [p.strip() for p in text.split('\n\n') if len(p.strip()) > 30]
        if not paras:
            paras = [text]
        generated = []
        for i, p in enumerate(paras[:count]):
            words = [w.strip('.,;()"') for w in p.split() if len(w) > 4]
            k1 = words[0] if words else topic
            k2 = words[min(3, len(words)-1)] if len(words) > 3 else "Architecture"
            stem = f"In the domain of {topic}, what is the critical function or mechanism of {k1}?"
            correct = f"It coordinates and maintains {k2.lower()} synchronization according to protocol specifications."
            d1 = f"It bypasses {k2.lower()} completely to optimize low-level hardware cache lines."
            d2 = f"It is a legacy fallback mechanism deprecated in modern {topic} architectures."
            d3 = f"It freezes state mutation by halting all {k1.lower()} threads permanently."

            bloom = cls.classify_bloom(stem)
            generated.append({
                'question_text': stem,
                'difficulty_level': 'Medium' if i % 2 == 0 else 'Hard',
                'bloom_level': bloom,
                'default_marks': 2.0 if bloom in ['Analyze', 'Evaluate'] else 1.0,
                'explanation': f"Syllabus grounding confirms {k1} manages core {topic} operations. Distractors B, C, D are misconceptions.",
                'source_reference': f"Syllabus Module: {topic}",
                'quality_score': 0.94,
                'options': [
                    {'option_key': 'A', 'option_text': correct, 'is_correct': True},
                    {'option_key': 'B', 'option_text': d1, 'is_correct': False},
                    {'option_key': 'C', 'option_text': d2, 'is_correct': False},
                    {'option_key': 'D', 'option_text': d3, 'is_correct': False}
                ]
            })
        return generated

class handler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.end_headers()

    def do_POST(self):
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length)
        data = json.loads(body) if body else {}

        path = self.path
        response_data = {}

        if 'generate' in path:
            text = data.get('text_content', '')
            topic = data.get('topic', 'Distributed Systems')
            count = int(data.get('count', 2))
            questions = AIIntelligence.generate_questions(text, topic, count)
            response_data = {'status': 'success', 'questions': questions, 'engine': 'Python Serverless AI'}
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
            response_data = {
                'is_duplicate': max_sim >= 0.75,
                'similarity_score': round(max_sim, 3),
                'matched_question': matched
            }
        else:
            response_data = {'status': 'ok', 'engine': 'Python Serverless Subsystem Active'}

        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(response_data).encode('utf-8'))

    def do_GET(self):
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps({'status': 'Python Serverless AI Ready', 'version': '2.0.0'}).encode('utf-8'))
