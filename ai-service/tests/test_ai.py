from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_similarity_check():
    res = client.post("/similarity-check", json={
        "candidate": "What is the Raft quorum size in a 5 node cluster?",
        "existing": ["What is the Raft quorum size in a 5 node cluster?"],
    })
    assert res.status_code == 200
    assert res.json()["is_duplicate"] is True
