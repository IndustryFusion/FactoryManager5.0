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

import { Controller, Get, Post, Body, Patch, Param, Delete, Req, UseGuards } from '@nestjs/common';
import { ContractService } from './contract.service';
import { CreateContractDto } from './dto/create-contract.dto';
import { UpdateContractDto } from './dto/update-contract.dto';
import { TokenService } from '../session/token.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('contract')
export class ContractController {
  constructor(
    private readonly contractService: ContractService,
    private readonly tokenService: TokenService
  ) {}

  @Get('get-contract-by-type/:contract_type')
  findByType(@Param('contract_type') contract_type: string, @Req() req: Request) {
    return this.contractService.findByType(contract_type, req);
  }

  @UseGuards(AuthGuard)
  @Get('get-all-contract-by-asset-type/:company_ifric_id')
  async findAllContractByAssetTypes(@Param('company_ifric_id') company_ifric_id: string, @Req() req: Request) {
    const token = await this.tokenService.getToken();
    return this.contractService.findAllContractByAssetTypes(company_ifric_id, token, req);
  }
}
