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

import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { FactoryPdtCacheService } from './factory-pdt-cache.service';
import { CreateFactoryPdtCacheDto, UpdateFactoryPdtCacheDto } from './dto/create-factory-pdt-cache.dto';

@Controller('factory-pdt-cache')
export class FactoryPdtCacheController {
  constructor(private readonly factoryPdtCacheService: FactoryPdtCacheService) {}

  @Post()
  create(@Body() createFactoryPdtCacheDto: CreateFactoryPdtCacheDto) {
    return this.factoryPdtCacheService.create(createFactoryPdtCacheDto);
  }

  @Get(":company_ifric_id")
  findAll(@Param('company_ifric_id') company_ifric_id: string) {
    return this.factoryPdtCacheService.findAll(company_ifric_id);
  }

  @Patch("update-factoy-and-shopfloor")
  updateFactoryAndShopFloor(@Body() data) {
    return this.factoryPdtCacheService.updateFactoryAndShopFloor(data);
  }
}
