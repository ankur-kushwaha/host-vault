'use client';

export type YoloSuggestion = {
  label: string;
  confidence: number;
};

export type YoloDetectionResult = {
  device: string;
  suggestions: YoloSuggestion[];
  inferenceMs: number;
};

type YoloModel = Awaited<ReturnType<(typeof import('@ultralytics/yolo'))['YOLO']['load']>>;

let modelPromise: Promise<YoloModel> | undefined;

async function getModel(): Promise<YoloModel> {
  if (!modelPromise) {
    modelPromise = import('@ultralytics/yolo').then(({ YOLO }) =>
      YOLO.load(process.env.NEXT_PUBLIC_YOLO26M_MODEL_URL || '/models/yolo26m.onnx', { device: 'auto' })
    ).catch((error) => {
      modelPromise = undefined;
      throw error;
    });
  }
  return modelPromise;
}

export async function identifyObjectsWithYolo26m(imageDataUrl: string): Promise<YoloDetectionResult> {
  const model = await getModel();
  const imageBlob = await fetch(imageDataUrl).then((response) => response.blob());
  const image = await createImageBitmap(imageBlob);
  try {
    const results = await model.predict(image, { conf: 0.2, iou: 0.5 });
    const suggestions = results.boxes
      .map((box) => ({ label: box.name, confidence: box.conf }))
      .sort((a, b) => b.confidence - a.confidence)
      .filter((suggestion, index, all) => all.findIndex((candidate) => candidate.label === suggestion.label) === index)
      .slice(0, 5);
    return { device: model.device, suggestions, inferenceMs: results.speed.inference };
  } finally {
    image.close();
  }
}
