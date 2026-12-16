import { createMultipleTypes } from '@/functions/createTypes';
import { Pipeline, PipelineStage } from '@fairgarden/design/data/pipeline';

const { types, AdditionalTypes } = createMultipleTypes(import.meta.url, {
  Pipeline,
  PipelineStage,
});

export const TypesPipeline = types;
export const TypesPipelineAdditional = AdditionalTypes;
