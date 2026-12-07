//
// Copyright (c) 2026 IB Systems GmbH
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
import { transformsProblem } from './transforms.validate';

import { BadRequestException } from '@nestjs/common';
import { onboardingUpdate } from './onboarding-asset.service';

describe('onboardingUpdate', () => {
  it('keeps schema fields and null, drops _id, __v and unknown keys', () => {
    const update = onboardingUpdate('dev1', {
      _id: 'abc', __v: 3, device_id: 'dev1', ip_address: '10.0.0.1', pdt_mqtt_port: 1883,
      secure_config: true, app_config: { a: { b: 1 } }, secondary_app_config: null, not_a_field: 'x',
    });
    expect(update).toEqual({
      device_id: 'dev1', ip_address: '10.0.0.1', pdt_mqtt_port: 1883,
      secure_config: true, app_config: { a: { b: 1 } }, secondary_app_config: null,
    });
  });

  it('drops operator and dotted keys at the top level', () => {
    expect(onboardingUpdate('dev1', { $where: '1', 'app_config.x': 1, $rename: { a: 'b' } })).toEqual({});
  });

  it.each([
    ['a body that is not an object', ['x']],
    ['a changed device_id', { device_id: 'other' }],
    ['an object in a plain field', { ip_address: { $ne: null } }],
    ['an operator key inside app_config', { app_config: { nested: { $gt: 1 } } }],
    ['app_config that is not an object', { app_config: 'text' }],
  ])('refuses %s', (_name, body) => {
    expect(() => onboardingUpdate('dev1', body)).toThrow(BadRequestException);
  });
});
