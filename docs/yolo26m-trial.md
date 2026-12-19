# YOLO26m browser trial

1. Install the Python export dependency: `python3 -m pip install ultralytics`.
2. Generate the local browser model: `python3 scripts/export-yolo26m.py`.
3. Set `NEXT_PUBLIC_ENABLE_YOLO26M=true` in `.env.local` and restart Next.js.
4. Add an item, choose a photo, and press **Try YOLO26m: suggest name & category**.

The generated ONNX file is intentionally ignored by Git. It is about 82 MB with the current FP32 export. The browser downloads it from this app on first inference and caches it; inference itself runs locally using WebGPU when available and CPU/WASM otherwise. The app suggests labels from the pretrained COCO object set; it does not identify product brands or exact models. Category suggestions are only mapped for a subset of recognizable labels and should be reviewed.

The browser runtime also fetches ONNX Runtime Web assets from its CDN unless configured otherwise. See the [Ultralytics browser runtime notes](https://github.com/ultralytics/inference/tree/main/web#requirements--notes).

Ultralytics lists YOLO26 and its browser runtime under AGPL-3.0 or an Enterprise License. Review the [Ultralytics licensing guidance](https://docs.ultralytics.com/models/yolo26/#what-license-does-yolo26-use) before distributing or using this in a closed-source internal product.
