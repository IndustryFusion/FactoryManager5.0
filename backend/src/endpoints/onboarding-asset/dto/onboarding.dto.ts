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

export interface OnboardingDto {
  ip_address: string;
  main_topic: string;
  protocol: string;
  app_config: Record<string, any>;
  secondary_app_config?: Record<string, any>;
  secondary_ip_address?: string;
  secondary_dataservice_image_config?: string;
  pod_name: string;
  pdt_mqtt_hostname: string;
  pdt_mqtt_port: number;
  secure_config: boolean;
  device_id: string;
  gateway_id: string;
  keycloak_url: string;
  realm_password: string;
  username_config: string;
  password_config: string;
  dataservice_image_config: string;
  agentservice_image_config: string;
}

// Value transforms, carried in app_config.fusionopcuadataservice.transforms and
// applied by the gateway's data service. See transforms.validate.ts.
export interface TransformCase {
  eq?: string;
  min?: number;
  max?: number;
  bit?: number;
  out: string;
}

export interface TransformRule {
  parameter: string;
  map?: { cases: TransformCase[]; fallback?: 'drop' | 'raw' | { value: string } };
  linear?: { factor: number; offset: number; decimals?: number; from?: string; to?: string };
  on_error?: string;
}

export interface Transforms {
  version: 1;
  rules: TransformRule[];
}
