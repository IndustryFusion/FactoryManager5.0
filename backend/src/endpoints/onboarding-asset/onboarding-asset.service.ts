// 
// Copyright (c) 2024 IB Systems GmbH 
// 
// Licensed under the Apache License, Version 2.0 (the "License"); 
// you may not use this file except in compliance with the License. 
// You may obtain a copy of the License at 
// 
//    http://www.apache.org/licenses/LICENSE-2.0 
// 
// Unless required by applicable law or agreed to in writing, software 
// distributed under the License is distributed on an "AS IS" BASIS, 
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. 
// See the License for the specific language governing permissions and 
// limitations under the License. 
// 

import { Injectable, NotFoundException, HttpException, HttpStatus, BadRequestException } from '@nestjs/common';
import axios from 'axios';
import * as YAML from 'js-yaml';
import { Onboarding, OnboardingSchema } from '../schemas/onboarding.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OnboardingDto } from './dto/onboarding.dto';
import { transformsProblem } from './transforms.validate';

import { upstreamMessage } from '../../utils/upstream-error';
import { requireString } from '../../utils/mongo-input';
// Fields a PATCH may set: the schema's own, without Mongo's _id and __v.
const UPDATABLE_FIELDS = new Set(Object.keys(OnboardingSchema.paths).filter((k) => k !== '_id' && k !== '__v'));
const OBJECT_FIELDS = new Set(['app_config', 'secondary_app_config']);

function hasOperatorKey(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(hasOperatorKey);
  if (value !== null && typeof value === 'object') {
    return Object.entries(value).some(([k, v]) => k.startsWith('$') || hasOperatorKey(v));
  }
  return false;
}

/**
 * The update document for a PATCH. Before, the request body went into `$set`
 * as it came, so a client could write any field, including keys that Mongo
 * reads as operators or dotted paths. Now only schema fields are copied;
 * `_id`, `__v` and unknown keys are dropped (the frontend sends the whole
 * record back), and `null` still clears a field.
 */
export function onboardingUpdate(id: string, data: unknown): Record<string, unknown> {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new BadRequestException('The update must be a JSON object');
  }
  const update: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (!UPDATABLE_FIELDS.has(key)) continue;
    if (key === 'device_id' && value !== id) {
      throw new BadRequestException('device_id cannot be changed');
    }
    if (OBJECT_FIELDS.has(key)) {
      if (value !== null && (typeof value !== 'object' || Array.isArray(value))) {
        throw new BadRequestException(`${key} must be an object or null`);
      }
      if (hasOperatorKey(value)) {
        throw new BadRequestException(`${key} must not contain keys starting with $`);
      }
    } else if (value !== null && typeof value === 'object') {
      throw new BadRequestException(`${key} must be a plain value`);
    }
    update[key] = value;
  }
  return update;
}

@Injectable()
export class OnboardingAssetService {

  constructor(
    @InjectModel(Onboarding.name, 'factory')
    private onboardingModel: Model<Onboarding>,
  ) { }

  // Rejects value transforms that are not well formed, in either app config.
  private checkTransforms(data: OnboardingDto) {
    const problem = transformsProblem(data?.app_config) ?? transformsProblem(data?.secondary_app_config);
    if (problem) {
      throw new BadRequestException(`Invalid value transforms: ${problem}`);
    }
  }

  async create(data: OnboardingDto) {
    try {
      this.checkTransforms(data);
      const onbaordDevice = await this.onboardingModel.findOne({ device_id: requireString(data.device_id, 'device_id') }).exec();
      if (onbaordDevice) {
        return {
          "success": false,
          "status": 409,
          "message": "Device already exists"
        }
      }
      const newOnboard = new this.onboardingModel(data);
      await newOnboard.save();
      return {
        "success": true,
        "status": 201,
        "message": "Created Successfully"
      }
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      } else if (err.response) {
        throw new HttpException(upstreamMessage(err), err.response.status);
      } else {
        throw new HttpException(err.message, HttpStatus.NOT_FOUND);
      }
    }
  }

  async findOne(id: string) {
    try {
      const onbaordDevice = await this.onboardingModel.findOne({ device_id: requireString(id, 'id') }).exec();
      if (!onbaordDevice) {
        throw new NotFoundException(`Device with id ${id} not found`);
      }
      return onbaordDevice;
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      } else if (err.response) {
        throw new HttpException(upstreamMessage(err), err.response.status);
      } else {
        throw new HttpException(err.message, HttpStatus.NOT_FOUND);
      }
    }
  }

  async update(id: string, data: OnboardingDto) {
    try {
      this.checkTransforms(data);
      const deviceId = requireString(id, 'id');
      const update = onboardingUpdate(deviceId, data);
      const onbaordDevice = await this.onboardingModel.findOne({ device_id: deviceId }).exec();
      if (!onbaordDevice) {
        throw new NotFoundException(`Device with id ${id} not found`);
      }

      await this.onboardingModel.findOneAndUpdate(
        { device_id: deviceId },
        { $set: update }
      ).exec();

      return {
        "success": true,
        "status": 204,
        "message": "Updated Successfully"
      }
      
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      } else if (err.response) {
        throw new HttpException(upstreamMessage(err), err.response.status);
      } else {
        throw new HttpException(err.message, HttpStatus.NOT_FOUND);
      }
    }
  }

  async findOneByIp(id: string) {
    try {
      const onbaordDevice = await this.onboardingModel.findOne({ ip_address: id }).exec();
      if (!onbaordDevice) {
        throw new NotFoundException(`Device with IP ${id} not found`);
      }
      return onbaordDevice;
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      } else if (err.response) {
        throw new HttpException(upstreamMessage(err), err.response.status);
      } else {
        throw new HttpException(err.message, HttpStatus.NOT_FOUND);
      }
    }
  }

}
