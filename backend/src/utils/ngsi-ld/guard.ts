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

import { HttpException, HttpStatus } from '@nestjs/common';
import { validateNgsiLd } from './validate';

/**
 * Refuses a Scorpio write that is not compliant, before anything is sent.
 * `requireId: false` checks an attrs-only payload (POST .../attrs).
 * Every write to FactoryManager's Scorpio goes through this, so nothing
 * non-compliant can land there, whichever code path produced it.
 */
export const assertCompliant = (payload: Record<string, any>, { requireId = true, label = 'entity' } = {}) => {
  const payloads = Array.isArray(payload) ? payload : [payload];
  const errors = payloads.flatMap((p) => validateNgsiLd(p, { requireId }).errors);
  if (errors.length) {
    throw new HttpException(
      { errorCode: 'FS_422', message: `Refused to write a non-compliant NGSI-LD ${label}`, errors },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
};
