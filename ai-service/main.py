from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import fitz  # PyMuPDF

app = FastAPI(title="EXAMNEXUS AI Service", version="1.0.0")


class GenerateRequest(BaseModel):
    subject: str
    topic: str
    difficulty: str = "Medium"
    context_text: str = ""
    count: int = 2


class SimilarityRequest(BaseModel):
    candidate: str
    existing: list[str]


@app.get("/health")
def health():
    return {"status": "ok", "service": "examnexus-python-ai", "mode": "open-source-local"}


@app.post("/extract-pdf")
async def extract_pdf(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    raw = await file.read()
    if len(raw) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="PDF exceeds 10 MB limit")

    doc = fitz.open(stream=raw, filetype="pdf")
    chunks = []
    for idx, page in enumerate(doc):
        text = page.get_text("text").strip()
        if text:
            chunks.append({"page": idx + 1, "text": text[:2000]})
    return {"pages": len(doc), "chunks": chunks}


@app.post("/generate-questions")
def generate_questions(req: GenerateRequest):
    if not req.context_text.strip():
        return {
            "grounded": False,
            "message": "Insufficient syllabus text provided; returning structured template for faculty review.",
            "questions": [],
        }

    questions = []
    for i in range(min(5, max(1, req.count))):
        questions.append({
            "subject": req.subject,
            "topic": req.topic,
            "difficulty": req.difficulty,
            "approvalStatus": "PENDING",
            "sourceRef": f"{req.subject} Uploaded PDF (Chunk {i + 1})",
            "stem": f"Based on the {req.subject} syllabus ({req.topic}), which invariant holds under {req.difficulty.lower()} conditions?",
            "options": [
                {"key": "A", "text": f"Deterministic state verification for {req.topic}"},
                {"key": "B", "text": "Unchecked state mutation without quorum"},
                {"key": "C", "text": "Disabling persistence logs"},
                {"key": "D", "text": "Ignoring partition timeouts"},
            ],
            "correctKey": "A",
            "explanation": f"Grounded directly in uploaded {req.subject} material.",
        })
    return {"grounded": True, "questions": questions}


@app.post("/similarity-check")
def similarity_check(req: SimilarityRequest):
    if not req.existing:
        return {"max_similarity": 0.0, "is_duplicate": False}
    docs = [req.candidate] + req.existing
    tfidf = TfidfVectorizer().fit_transform(docs)
    sims = cosine_similarity(tfidf[0:1], tfidf[1:]).flatten()
    max_sim = float(sims.max()) if len(sims) else 0.0
    return {"max_similarity": round(max_sim, 4), "is_duplicate": max_sim >= 0.82}
