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

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { CreateFactoryPdtCacheDto, UpdateFactoryPdtCacheDto } from './dto/create-factory-pdt-cache.dto';
import { HttpException, HttpStatus } from '@nestjs/common';
import { Request } from 'express';
import axios from 'axios';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FactoryPdtCache } from '../schemas/factory-pdt-cache.schema';

import { upstreamMessage } from '../../utils/upstream-error';
import { productImageNeedsRepair, repairProductImagePipeline } from '../../utils/image-list';
@Injectable()
export class FactoryPdtCacheService implements OnModuleInit {
  private readonly logger = new Logger(FactoryPdtCacheService.name);
  constructor(
    @InjectModel(FactoryPdtCache.name)
    private readonly factoryPdtCacheModel: Model<FactoryPdtCache>,
  ){}
  private readonly ifxPlatformUrl = process.env.IFX_PLATFORM_BACKEND_URL;

  async onModuleInit() {
    try {
      // Repair product_image into a clean flat list of URLs. Rows cached while it was a
      // single string become a list ("NULL"/"" become []), and rows an earlier version
      // of this migration wrapped into a list inside a list are flattened back. Only
      // rows that need it are touched, so running this on every start - and twice, as
      // this service is provided by both AppModule and FactoryPdtCacheModule - is safe.
      const result = await this.factoryPdtCacheModel.updateMany(
        productImageNeedsRepair,
        repairProductImagePipeline,
        { updatePipeline: true },
      );
      if (result.modifiedCount > 0) {
        console.log(`Migration: repaired 'product_image' on ${result.modifiedCount} cached product(s)`);
      }
    } catch (error) {
      console.error('Error during factory-pdt-cache product_image migration:', error);
    }
  }

  create(createFactoryPdtCacheDto: CreateFactoryPdtCacheDto) {
    return 'This action adds a new factoryPdtCache';
  }

  async findAll(company_ifric_id: string) {
    try {
      const rows = await this.factoryPdtCacheModel.find({company_ifric_id}).sort({_id: -1, "meta_data.created_at": -1});
      // What the Assets table shows: FactoryManager's copy of IFX's product list.
      this.logger.log(`[assets-table ${company_ifric_id}] ${rows.length} product row(s)`);
      return rows;
    } catch(err) {
      if (err instanceof HttpException) {
        throw err;
      } else if(err.response) {
        throw new HttpException(upstreamMessage(err), err.response.status);
      } else {
        throw new HttpException(err.message, HttpStatus.INTERNAL_SERVER_ERROR);
      }
    }
  }
  /**
   * Takes a shop floor off the assets that are no longer on it, and lets an
   * asset go once it is on no shop floor at all.
   *
   * The counterpart to updateFactoryAndShopFloor, which only ever adds. With
   * nothing to remove a shop floor, an asset kept `factory_site` forever —
   * and the "available assets" list only shows rows whose `factory_site` is
   * empty, so a removed asset appeared in no list at all and could never be
   * placed again.
   *
   * `keepAssetIds` are the assets still on the floor; everything else that
   * still claims it is released. Safe with an empty list, which is what a
   * deleted shop floor and an emptied one both pass.
   */
  async releaseFromShopFloor(shopFloorId: string, keepAssetIds: string[] = []) {
    try {
      return await this.factoryPdtCacheModel.updateMany(
        { shop_floor: shopFloorId, id: { $nin: keepAssetIds } },
        [
          {
            $set: {
              shop_floor: {
                $setDifference: [{ $ifNull: ['$shop_floor', []] }, [shopFloorId]],
              },
              isCacheUpdated: true,
            },
          },
          {
            // A second stage, so this sees the list the first one just wrote.
            $set: {
              factory_site: {
                $cond: [{ $eq: ['$shop_floor', []] }, '', '$factory_site'],
              },
            },
          },
        ],
        { updatePipeline: true },
      );
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      }
      throw new HttpException(err.message, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async updateFactoryAndShopFloor(data: Record<string, any>) {
    try {
      const shopFloors = Array.isArray(data.shop_floor) ? data.shop_floor : [data.shop_floor];
      return await this.factoryPdtCacheModel.updateMany(
        {id: { $in: data.assetIds }}, 
        [
          {
            $set: {
              factory_site: data.factory_site,
              isCacheUpdated: true,
              shop_floor: {
                $cond: [
                  { $isArray: "$shop_floor" },
                  { $setUnion: ["$shop_floor", shopFloors] },
                  { $cond: [
                    { $or: [{ $eq: ["$shop_floor", ""] }, { $eq: ["$shop_floor", null] }] },
                    shopFloors,
                    { $setUnion: [["$shop_floor"], shopFloors] }
                  ]}
                ]
              }
            }
          }
        ],
        { updatePipeline: true }
      )
    } catch(err) {
      if (err instanceof HttpException) {
        throw err;
      } else if(err.response) {
        throw new HttpException(upstreamMessage(err), err.response.status);
      } else {
        throw new HttpException(err.message, HttpStatus.INTERNAL_SERVER_ERROR);
      }
    }
  }

  async updateProductLine(data: Record<string, string[]>) {
    try {
      await Promise.all(
        Object.entries(data).map(async ([subFlowId, assetIds]) => {
          // need to remove product_line for assets removed from the production line
          // filter out assets which are matching with current product_line but not present in react flow
          const matchingAssetData = await this.factoryPdtCacheModel.find({product_line: subFlowId}).lean();
          if(matchingAssetData.length) {
            const matchingAssetIds = matchingAssetData.map(asset => asset.id);
            const filteredAssetIds = matchingAssetIds.filter(id => !assetIds.includes(id));
            await this.factoryPdtCacheModel.updateMany(
              {id: {$in: filteredAssetIds}},
              { $pull: { product_line: subFlowId } }
            )
          }

          await this.factoryPdtCacheModel.updateMany(
            { id: { $in: assetIds } },
            { $addToSet: { product_line: subFlowId } }
          )
        })
      );
      return {
        status: 204,
        message: "product_line updated successfully"
      }
    } catch(err) {
      if (err instanceof HttpException) {
        throw err;
      } else if(err.response) {
        throw new HttpException(upstreamMessage(err), err.response.status);
      } else {
        throw new HttpException(err.message, HttpStatus.INTERNAL_SERVER_ERROR);
      }
    }
  }
}

