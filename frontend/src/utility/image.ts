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

// Returns the first usable image of a product row. `product_image` is a string[]
// but older cache rows may still carry a single string ("NULL" when unset).
export const firstImage = (v: unknown): string | undefined => {
  const images = Array.isArray(v) ? v : [v];
  return images.find((img): img is string => typeof img === 'string' && img !== '' && img !== 'NULL');
};
