from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.security import create_access_token, decode_access_token, hash_password, verify_password
from app.main import app
from app.services.kinematics_service import kinematics_service


def test_password_hashing_roundtrip() -> None:
    hashed = hash_password("JaipurTest123")
    assert verify_password("JaipurTest123", hashed)
    assert not verify_password("WrongPassword", hashed)


def test_jwt_roundtrip() -> None:
    token = create_access_token(subject="director@aikathputli.in", role="director")
    payload = decode_access_token(token)
    assert payload["sub"] == "director@aikathputli.in"
    assert payload["role"] == "director"


def test_settings_database_url_port() -> None:
    s = Settings(postgres_port=5432, postgres_db="aikatputli")
    assert s.effective_postgres_port == 5432
    assert "/aikatputli" in s.effective_database_url


def test_openapi_routes_registered() -> None:
    paths = set(app.openapi()["paths"].keys())
    expected = {
        "/api/health",
        "/api/auth/login",
        "/api/stage/config",
        "/api/admin/overview",
        "/api/admin/ollama/models",
        "/api/admin/ollama/pull",
        "/api/admin/config",
        "/api/admin/quizzes",
        "/api/admin/quizzes/{quiz_id}",
        "/api/admin/logs",
    }
    assert expected.issubset(paths)


def test_admin_overview_requires_auth() -> None:
    client = TestClient(app, raise_server_exceptions=False)
    resp = client.get("/api/admin/overview")
    assert resp.status_code == 401


def test_kinematics_rig_frame_streams_joint_coordinates() -> None:
    frame = kinematics_service.build_rig_frame("folk-dance", elapsed_s=0.45)
    assert frame["type"] == "rig_frame"
    assert frame["state_trigger"] == "folk-dance"
    assert frame["tempo_bpm"] > 0
    for role in ("sutradhar", "nrityangana"):
        pose = frame["puppets"][role]
        assert len(pose["pelvis"]) == 2
        assert len(pose["l_wrist"]) == 2
        assert len(pose["r_wrist"]) == 2
        assert len(pose["l_foot"]) == 2
        assert len(pose["r_foot"]) == 2
        assert "image" not in pose


