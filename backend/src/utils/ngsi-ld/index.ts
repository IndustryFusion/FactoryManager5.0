//
// Copyright (c) 2026 IndustryFusion Foundation
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//   http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//

// IFX <-> NGSI-LD adapter. IFX edits products in its own free-form JSON-LD;
// FactoryManager's Scorpio holds only compliant NGSI-LD. Every product that
// enters FactoryManager goes through toNgsiLd, and everything written to
// Scorpio goes through validateNgsiLd first.
export { toNgsiLd, datasetIdFor, isUri } from './to-ngsi-ld';
export type { ConversionResult, TemplateField, TemplateProperties } from './to-ngsi-ld';
export { fromNgsiLd } from './from-ngsi-ld';
export { validateNgsiLd } from './validate';
export type { ValidationResult } from './validate';
export { mergeForSync } from './merge-for-sync';
export { assertCompliant } from './guard';
export { fetchTemplateProperties, templateCache } from './template-source';
export type { SyncPlan } from './merge-for-sync';
export { attrValue, linkTargets, normalizeForScorpio, prepareForScorpio, replaceEntity, toLinks } from './scorpio-write';
