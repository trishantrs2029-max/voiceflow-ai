from fastapi.testclient import TestClient


def test_create_transcription(client: TestClient) -> None:
    payload = {
        "title": "Team Standup Hinglish",
        "text": "Aaj ka sprint review 4 PM ko hai, please update your Jira tickets.",
        "language": "hi-en",
        "duration": 18.5,
    }
    response = client.post("/api/transcriptions", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["id"] >= 1
    assert data["title"] == payload["title"]
    assert data["text"] == payload["text"]
    assert data["language"] == "hi-en"
    assert data["duration"] == 18.5
    assert "created_at" in data
    assert "updated_at" in data


def test_fetch_transcription_history_with_filters(client: TestClient) -> None:
    items = [
        {
            "title": "English Intro",
            "text": "Welcome to VoiceFlow AI.",
            "language": "en",
            "duration": 10.0,
        },
        {
            "title": "Hindi Meeting",
            "text": "Kal subah meeting hogi.",
            "language": "hi",
            "duration": 15.0,
        },
        {
            "title": "Hinglish Call",
            "text": "Client ne bola ki deployment aaj hi karna hai.",
            "language": "hi-en",
            "duration": 22.0,
        },
    ]
    for item in items:
        res = client.post("/api/transcriptions", json=item)
        assert res.status_code == 201

    # Fetch all
    res = client.get("/api/transcriptions?page=1&page_size=10")
    assert res.status_code == 200
    body = res.json()
    assert body["total"] == 3
    assert len(body["items"]) == 3

    # Filter by language
    res_hi = client.get("/api/transcriptions?language=hi-en")
    assert res_hi.status_code == 200
    assert res_hi.json()["total"] == 1
    assert res_hi.json()["items"][0]["title"] == "Hinglish Call"

    # Search by text
    res_search = client.get("/api/transcriptions?search=deployment")
    assert res_search.status_code == 200
    assert res_search.json()["total"] == 1
    assert res_search.json()["items"][0]["title"] == "Hinglish Call"

    # Sort oldest first
    res_oldest = client.get("/api/transcriptions?sort=oldest")
    assert res_oldest.status_code == 200
    assert res_oldest.json()["items"][0]["title"] == "English Intro"


def test_update_transcription(client: TestClient) -> None:
    create_res = client.post(
        "/api/transcriptions",
        json={
            "title": "Draft Note",
            "text": "Initial text",
            "language": "en",
            "duration": 5.0,
        },
    )
    created_id = create_res.json()["id"]

    update_res = client.put(
        f"/api/transcriptions/{created_id}",
        json={"title": "Final Note", "text": "Updated transcription text"},
    )
    assert update_res.status_code == 200
    updated = update_res.json()
    assert updated["title"] == "Final Note"
    assert updated["text"] == "Updated transcription text"
    assert updated["language"] == "en"


def test_delete_transcription(client: TestClient) -> None:
    create_res = client.post(
        "/api/transcriptions",
        json={
            "title": "To Delete",
            "text": "Temporary note",
            "language": "en",
            "duration": 3.0,
        },
    )
    created_id = create_res.json()["id"]

    del_res = client.delete(f"/api/transcriptions/{created_id}")
    assert del_res.status_code == 200
    assert del_res.json()["id"] == created_id

    get_res = client.get(f"/api/transcriptions/{created_id}")
    assert get_res.status_code == 404


def test_invalid_transcription_ids(client: TestClient) -> None:
    assert client.get("/api/transcriptions/99999").status_code == 404
    assert (
        client.put("/api/transcriptions/99999", json={"title": "X"}).status_code == 404
    )
    assert client.delete("/api/transcriptions/99999").status_code == 404
    assert client.get("/api/transcriptions/not-an-int").status_code == 422


def test_empty_transcription_validation(client: TestClient) -> None:
    res_empty_text = client.post(
        "/api/transcriptions",
        json={"title": "Valid Title", "text": "   ", "language": "en", "duration": 1.0},
    )
    assert res_empty_text.status_code == 422

    res_empty_title = client.post(
        "/api/transcriptions",
        json={"title": "", "text": "Valid text", "language": "en", "duration": 1.0},
    )
    assert res_empty_title.status_code == 422
