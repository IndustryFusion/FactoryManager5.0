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

import { Global, Module } from '@nestjs/common';
import { RealtimePresenceService } from './realtime-presence.service';

/**
 * Global so that every consumer shares ONE presence instance.
 *
 * PgRestGateway is provided by both PgRestGatewayModule and AppModule, so it is
 * instantiated more than once. Presence must not be — if each gateway got its
 * own counter, the connect/disconnect events would be split across instances and
 * the realtime jobs would never start or stop correctly.
 */
@Global()
@Module({
  providers: [RealtimePresenceService],
  exports: [RealtimePresenceService],
})
export class RealtimeModule {}
