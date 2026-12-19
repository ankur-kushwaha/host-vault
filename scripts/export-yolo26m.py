import ast
from collections import Counter
from pathlib import Path

import onnx
import yaml
from ultralytics import YOLO


project_root = Path(__file__).resolve().parents[1]
model_dir = project_root / "public" / "models"
model_dir.mkdir(parents=True, exist_ok=True)
output = model_dir / "yolo26m.onnx"


def embed_runtime_metadata(path: Path) -> None:
    model = onnx.load(str(path))
    props = {item.key: item.value for item in model.metadata_props}
    weight_types = Counter(item.data_type for item in model.graph.initializer)
    names = ast.literal_eval(props["names"])
    metadata = {
        "description": props.get("description", "Ultralytics YOLO26m model trained on COCO"),
        "author": props.get("author", "Ultralytics"),
        "date": props.get("date", ""),
        "version": props.get("version", ""),
        "license": props.get("license", "AGPL-3.0 License"),
        "docs": props.get("docs", "https://docs.ultralytics.com"),
        "task": props.get("task", "detect"),
        "stride": int(props.get("stride", "32")),
        "batch": int(props.get("batch", "1")),
        "imgsz": yaml.safe_load(props.get("imgsz", "[640, 640]")),
        "channels": int(props.get("channels", "3")),
        "half": weight_types[onnx.TensorProto.FLOAT16] > weight_types[onnx.TensorProto.FLOAT],
        "end2end": props.get("end2end", "false").lower() == "true",
        "names": {int(class_id): name for class_id, name in names.items()},
    }
    del model.metadata_props[:]
    for key, value in props.items():
        entry = model.metadata_props.add()
        entry.key = key
        entry.value = value
    entry = model.metadata_props.add()
    entry.key = "metadata"
    entry.value = yaml.safe_dump(metadata, sort_keys=False)
    onnx.save(model, str(path))

if not output.exists():
    exported = Path(YOLO("yolo26m.pt").export(format="onnx", imgsz=640, simplify=False))
    if exported.resolve() != output.resolve():
        exported.replace(output)

embed_runtime_metadata(output)
print(f"YOLO26m browser model: {output} ({output.stat().st_size / 1_000_000:.1f} MB)")
