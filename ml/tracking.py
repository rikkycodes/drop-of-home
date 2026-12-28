"""Archive each distinct evaluated model bundle once, without sending data off-machine."""

from pathlib import Path
import hashlib, json, mlflow


def flatten(obj, key=""):
    if isinstance(obj, dict):
        for k, v in obj.items():
            yield from flatten(v, (key + "." + k).strip(".").replace(" ", "_"))
    elif isinstance(obj, (int, float)):
        yield key, float(obj)


def track():
    uri = "sqlite:////runs/tracker.db"
    mlflow.set_tracking_uri(uri)
    name = "Drop of Home"
    if not mlflow.get_experiment_by_name(name):
        mlflow.create_experiment(name, artifact_location="file:///runs/artifacts")
    ex = mlflow.set_experiment(name)
    paths = sorted(Path("models").glob("*")) + sorted(Path("metrics").glob("*.json"))
    version = hashlib.sha256(b"".join(f.read_bytes() for f in paths)).hexdigest()
    if len(
        mlflow.search_runs(
            [ex.experiment_id],
            filter_string=f"tags.bundle = '{version}' and attributes.status = 'FINISHED'",
        )
    ):
        return
    with mlflow.start_run(run_name="bundle-" + version[:10], tags={"bundle": version}):
        mlflow.log_params(
            {
                "seed": 42,
                "classifier": "XGBoost",
                "forecast": "Ridge",
                "distance_reference": "Uniform 0-18km",
            }
        )
        for path in paths:
            mlflow.log_artifact(str(path), path.parent.name)
            if path.stem in ("report", "evaluation", "unseen", "comparison", "challenge"):
                mlflow.log_metrics(
                    dict(flatten(json.loads(path.read_text()), path.stem))
                )


if __name__ == "__main__":
    track()
