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

import { Controller, Get, Post, Body, Patch, Param, Delete, Res, Req } from '@nestjs/common';
import { CompanyService } from './company.service';
import { Response, Request } from 'express';
import { TokenService } from '../session/token.service';

@Controller('company')
export class CompanyController {
  constructor(
    private readonly companyService: CompanyService,
    private readonly tokenService: TokenService
  ) {}

  @Get('get-sync-pdt-data/:company_ifric_id')
  getSyncPdtData(@Param('company_ifric_id') company_ifric_id: string, @Req() req: Request) {
    return this.companyService.getSyncPdtData(company_ifric_id, req);
  }

  @Get('get-sync-pdt-count/:company_ifric_id')
  getSyncPdtCountData(@Param('company_ifric_id') company_ifric_id: string, @Req() req: Request) {
    return this.companyService.getSyncPdtCountData(company_ifric_id, req);
  }

  @Post('sync-pdt/:company_ifric_id') 
  async syncPdt(@Param('company_ifric_id') company_ifric_id: string, @Req() req: Request, @Res() res: Response) {
    res.setHeader("Content-Type", "application/x-ndjson");
    res.setHeader("Transfer-Encoding", "chunked");
    res.setHeader("Cache-Control", "no-cache");
    const token = await this.tokenService.getToken();
    return this.companyService.syncPdt(company_ifric_id, token, req, res);
  }
}
