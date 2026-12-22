from pathlib import Path

from models import predict_model
from models.model_utils import DEFAULT_MODEL_PATH


def test_model_path_defaults_to_original_private_backend_artifact(monkeypatch):
    monkeypatch.delenv("MIMICTRACE_MODEL_PATH", raising=False)
    assert predict_model._model_path() == DEFAULT_MODEL_PATH
    assert DEFAULT_MODEL_PATH.name == "phishing_url_model.joblib"


def test_model_path_can_point_to_private_backend_storage(monkeypatch, tmp_path):
    artifact = tmp_path / "phishing_url_model.joblib"
    monkeypatch.setenv("MIMICTRACE_MODEL_PATH", str(artifact))
    assert predict_model._model_path() == Path(artifact)
    # Resolution does not copy, create, replace, or relax verification for artifacts.
    assert not artifact.exists()


def test_model_path_override_is_passed_to_hash_verified_loader(monkeypatch, tmp_path):
    artifact = tmp_path / "phishing_url_model.joblib"
    monkeypatch.setenv("MIMICTRACE_MODEL_PATH", str(artifact))
    captured = {}

    class FakeModel:
        def predict(self, row):
            return [0]

    def fake_load_model(model_path):
        captured["model_path"] = Path(model_path)
        return {
            "model": FakeModel(),
            "feature_names": ["unused"],
            "dataset": {"model_label_mapping": {"0": "legitimate", "1": "phishing"}},
        }

    monkeypatch.setattr(predict_model, "load_model", fake_load_model)
    result = predict_model.predict_url_features({"unused": 1})

    assert captured["model_path"] == artifact
    assert result["status"] == "available"
    assert result["label"] == "legitimate"
    assert result["is_phishing"] is False
