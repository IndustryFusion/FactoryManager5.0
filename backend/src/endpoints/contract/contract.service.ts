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

import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreateContractDto } from './dto/create-contract.dto';
import { UpdateContractDto } from './dto/update-contract.dto';
import axios from 'axios';
import { urlSegment } from '../../utils/url-segment';

@Injectable()
export class ContractService {
  private readonly ifxUrl = process.env.IFX_PLATFORM_BACKEND_URL;
  private readonly scorpioUrl = process.env.SCORPIO_URL;
  private readonly registryUrl = process.env.IFRIC_REGISTRY_BACKEND_URL;

  async findByType(contract_type: string, req: Request) {
    try {
      const response = await axios.get(`${this.ifxUrl}/contract/get-contract-by-type/${encodeURIComponent(contract_type)}`, {
        headers: { 'Authorization': req.headers['authorization'] },
      });
      return response.data;
    } catch (err) {
      throw new NotFoundException(`Failed to fetch contract by type ${contract_type}: ${err.message}`);
    }
  }

  async findAllContractByAssetTypes(company_ifric_id: string, token: string, req: Request) {
    try {
      const contractData = [];
      const headers = {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/ld+json',
        'Accept': 'application/ld+json'
      };

      const registryHeaders = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': req.headers['authorization']
      };

      const companyData = await axios.get(`${this.registryUrl}/auth/get-company-details/${urlSegment(company_ifric_id)}`, { headers: registryHeaders });
      if (!(companyData.data.length)) {
        return {
          status: 404,
          message: 'No company found with the provided ID'
        };
      }

      const response = await axios.get(`${this.registryUrl}/auth/get-owner-asset/${companyData.data[0]['_id']}`, { headers: registryHeaders });

      const typeArr = [];
      for (let i = 0; i < response.data.length; i++) {
        const assetId = response.data[i].asset_ifric_id;
        try {
          const scorpioResponse = await axios.get(`${this.scorpioUrl}/${assetId}`, { headers });
          console.log('scorpioResponseType', scorpioResponse.data.type);
          typeArr.push(scorpioResponse.data.type);
        } catch (err) {
          // console.log("Error fetching asset", i, err)
          continue;
        }
      }

      for (let i = 0; i < typeArr.length; i++) {
        let type = typeArr[i];
        const response = await axios.get(`${this.ifxUrl}/contract/get-contract-by-asset-type/${btoa(type)}`, { headers: registryHeaders });
        if (response.data.length > 0) {
          contractData.push(...response.data);
        }
      }
      return contractData;
    } catch (err) {
      throw new NotFoundException(`Failed to fetch all contract by asset type: ${err.message}`);
    }
  }
}