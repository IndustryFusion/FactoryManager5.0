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

/**
 * Normalises a product image value into a flat list of image URLs.
 *
 * IFX used to send `product_image` as a single string ("NULL" when unset) and now
 * sends a string[]. Used as a Mongoose setter so every shape is stored as a list.
 *
 * A list inside a list is flattened by one level: rows like that were written by
 * an earlier version of the startup migration below, and IFX's own cache has held
 * them too (its DPP import wrapped a list again). Anything deeper is not an image
 * list and is dropped rather than guessed at.
 */
export function toImageList(v: unknown): string[] {
  if (Array.isArray(v)) {
    return v
      .flatMap((img) => (Array.isArray(img) ? img : [img]))
      .filter((img): img is string => typeof img === 'string' && img !== '' && img !== 'NULL');
  }
  if (typeof v === 'string') {
    return v === '' || v === 'NULL' ? [] : [v];
  }
  return [];
}

/**
 * The cached rows whose `product_image` is not yet a clean flat list: a string,
 * a list holding a list, or a list holding the "" / "NULL" placeholders.
 *
 * The string test goes through `$expr` on purpose. `{ product_image: { $type:
 * 'string' } }` also matches a *list* that contains a string, which is every
 * correct row - the old migration used it, and so wrapped every good list into a
 * list inside a list on each start, which then read as "no image".
 */
export const productImageNeedsRepair = {
  $or: [
    { $expr: { $eq: [{ $type: '$product_image' }, 'string'] } },
    { product_image: { $elemMatch: { $type: 'array' } } },
    { product_image: { $in: ['', 'NULL'] } },
  ],
};

/**
 * Update pipeline doing in the database what toImageList does in code: a string
 * becomes a one-entry list, one level of nesting is flattened, and anything that
 * is not a real URL ("", "NULL", non-strings) is dropped. Running it on a row that
 * is already clean leaves the row unchanged, so the migration is safe to repeat.
 */
export const repairProductImagePipeline = [
  {
    $set: {
      product_image: {
        $let: {
          vars: {
            asList: {
              $cond: [
                { $eq: [{ $type: '$product_image' }, 'string'] },
                ['$product_image'],
                { $ifNull: ['$product_image', []] },
              ],
            },
          },
          in: {
            $filter: {
              input: {
                $reduce: {
                  input: '$$asList',
                  initialValue: [],
                  in: {
                    $concatArrays: ['$$value', { $cond: [{ $isArray: '$$this' }, '$$this', ['$$this']] }],
                  },
                },
              },
              as: 'url',
              cond: {
                $and: [
                  { $eq: [{ $type: '$$url' }, 'string'] },
                  { $not: [{ $in: ['$$url', ['', 'NULL']] }] },
                ],
              },
            },
          },
        },
      },
    },
  },
];
