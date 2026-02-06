export type Purpose = "upscale" | "denoise" | "deblur";

export type ModelOption = {
  value: string;
  label: string;
  description: string;
};

export type ScaleOption = {
  value: number;
  label: string;
};

export type ProcessingStep = "loading-model" | "inferencing" | "encoding";

export type ProcessingState = {
  step: ProcessingStep;
  progress: number;
  message: string;
};

export type AppState = "idle" | "converting" | "uploaded" | "processing" | "complete" | "error";

export interface SourceImage {
  file: File;
  url: string;
  width: number;
  height: number;
  name: string;
}

export interface ProcessConfig {
  purpose: Purpose;
  model: string;
  scale: number;
}

export interface ProcessResult {
  url: string;
  width: number;
  height: number;
  processingTime: number;
  usedFallback: boolean;
}
