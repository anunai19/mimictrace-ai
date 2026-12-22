import logging
import os
from functools import lru_cache
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.pipeline import Pipeline

from models.model_utils import (
    DEFAULT_MODEL_PATH,
    EXPECTED_MODEL_SHA256,
    verify_model_artifact,
)


logger = logging.getLogger(__name__)


class ModelUnavailableError(Exception):
    pass


class ModelIntegrityError(ModelUnavailableError):
    """The artifact hash did not match the pinned production artifact."""


class ModelPredictionError(Exception):
    pass


def _model_path() -> Path:
    """Return the private backend artifact location without changing its default."""
    configured_path = os.getenv("MIMICTRACE_MODEL_PATH", "").strip()
    if not configured_path:
        return DEFAULT_MODEL_PATH
    return Path(configured_path).expanduser()


@lru_cache(maxsize=1)
def load_model(model_path=DEFAULT_MODEL_PATH, *, expected_sha256=EXPECTED_MODEL_SHA256):
    """Load the local model artifact only after hash verification.

    Production callers use the pinned artifact hash. Passing
    ``expected_sha256=None`` is an explicit opt-out for synthetic tests.
    """
    model_path = Path(model_path)
    if not model_path.is_file():
        raise ModelUnavailableError("The prediction model file is missing.")

    try:
        verified_hash = verify_model_artifact(model_path, expected_sha256)
    except ValueError as error:
        logger.warning("Refusing to load unverified model artifact: %s", error)
        raise ModelIntegrityError(
            "The saved prediction model hash is not approved."
        ) from error

    try:
        # joblib uses pickle; load only after the artifact hash is verified.
        artifact = joblib.load(model_path)
    except Exception as error:
        logger.exception("Failed to load local prediction artifact (SHA-256 %s).", verified_hash)
        raise ModelUnavailableError(
            "The saved prediction model could not be loaded."
        ) from error

    required_keys = {"model", "feature_names", "dataset"}
    if not isinstance(artifact, dict) or not required_keys.issubset(artifact):
        raise ModelUnavailableError("The saved prediction model is invalid.")

    model = artifact["model"]
    feature_names = artifact["feature_names"]
    dataset_metadata = artifact["dataset"]
    if (
        not isinstance(model, Pipeline)
        or not {"scaler", "classifier"}.issubset(model.named_steps)
        or not isinstance(feature_names, list)
        or not feature_names
        or not all(isinstance(name, str) for name in feature_names)
        or len(set(feature_names)) != len(feature_names)
        or not isinstance(dataset_metadata, dict)
        or dataset_metadata.get("model_label_mapping")
        != {"0": "legitimate", "1": "phishing"}
    ):
        raise ModelUnavailableError("The saved prediction model is invalid.")

    return artifact


def predict_url_features(features):
    artifact = load_model(_model_path())
    feature_names = artifact["feature_names"]
    if not isinstance(features, dict) or set(features) != set(feature_names):
        raise ModelPredictionError(
            "Extracted URL features do not match the model feature schema."
        )

    try:
        row = pd.DataFrame(
            [{name: features[name] for name in feature_names}],
            columns=feature_names
        )
        if not np.isfinite(row.to_numpy(dtype=float)).all():
            raise ModelPredictionError("Extracted URL features are not finite.")
        predicted_label = int(artifact["model"].predict(row)[0])
    except ModelPredictionError:
        raise
    except Exception as error:
        logger.exception("Model inference failed.")
        raise ModelPredictionError(
            "The model could not generate a prediction."
        ) from error

    if predicted_label not in (0, 1):
        raise ModelPredictionError("The model returned an unsupported label.")

    return {
        "status": "available",
        "label": artifact["dataset"]["model_label_mapping"][str(predicted_label)],
        "is_phishing": predicted_label == 1,
        "disclaimer": (
            "This model output is an estimate, not a guaranteed security verdict."
        )
    }
