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

import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import axios, { Axios } from 'axios';
import { CompactEncrypt } from 'jose';
import { createHash } from 'crypto';

import { upstreamMessage } from '../../utils/upstream-error';
import { urlSegment } from '../../utils/url-segment';
@Injectable()
export class CertificateService {

  private readonly ifricRegistryUrl = process.env.IFRIC_REGISTRY_BACKEND_URL;
  private readonly ifxPlatformUrl = process.env.IFX_PLATFORM_BACKEND_URL;
  private readonly icidServiceUrl = process.env.ICID_SERVICE_BACKEND_URL;

  mask(input: string, key: string): string {
    return input.split('').map((char, i) =>
      (char.charCodeAt(0) ^ key.charCodeAt(i % key.length)).toString(16).padStart(2, '0')
    ).join('');
  }
  
  deriveKey(secret: string): Uint8Array {
    const hash = createHash('sha256');
    hash.update(secret);
    return new Uint8Array(hash.digest());
  }
  
  async encryptData(data: string) {
    const encoder = new TextEncoder();
    const encryptionKey = await this.deriveKey(process.env.JWT_SECRET);

    const encrypted = await new CompactEncrypt(encoder.encode(data))
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .encrypt(encryptionKey);
    return encrypted;
  }
  
  async generateCompanyCertificate(company_ifric_id: string, expiry: Date, user_email: string, req: Request) {
    try {

      const companyVerified = true;

      if (!companyVerified) {
        return {
          "success": false,
          "status": 422,
          "message": "Company Verified Fail, update company with valid registration number"
        }
      }

      const registryHeaders = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': req.headers['authorization']
      };

      // check whether the last created certificate is valid or expired or not
      const checkLastCertificate = await axios.get(`${this.ifricRegistryUrl}/certificate/get-company-certificate/${urlSegment(company_ifric_id)}`, { headers: registryHeaders });

      if (checkLastCertificate.data.length > 0) {
        const verifyLastCertificate = await axios.post(`${this.ifricRegistryUrl}/certificate/verify-company-certificate`, {
          certificate_data: checkLastCertificate.data[0].certificate_data,
          company_ifric_id,
        }, {
          headers: registryHeaders
        });

        if (verifyLastCertificate.data.valid) {
          return {
            success: false,
            status: 400,
            message: 'Cannot create more than one active certificate'
          };
        }
      }

      const response = await axios.post(`${this.ifricRegistryUrl}/certificate/create-company-certificate`, {
        company_ifric_id,
        expiry,
        user_email
      }, {
        headers: registryHeaders
      });

      return response.data;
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

  async getCompanyDetailsbyRecord(company_id: string, req: Request) {
    try {
      const registryHeaders = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': req.headers['authorization']
      };
      const companyCertificates = await axios.get(`${this.ifricRegistryUrl}/auth/get-company-details-id/${urlSegment(company_id)}`, { headers: registryHeaders });
      return companyCertificates.data;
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


  async getCompanyCertificates(company_ifric_id: string, req: Request) {
    try {
      const registryHeaders = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': req.headers['authorization']
      };
      const companyCertificates = await axios.get(`${this.ifricRegistryUrl}/certificate/get-company-certificate/${urlSegment(company_ifric_id)}`, { headers: registryHeaders });
      return companyCertificates.data;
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


  async verifyCompanyCertificate(company_ifric_id: string, req: Request) {
    try {
            const registryHeaders = {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              'Authorization': req.headers['authorization']
            };
            // check whether the last created certificate is valid or expired or not
            const checkLastCertificate = await axios.get(`${this.ifricRegistryUrl}/certificate/get-company-certificate/${urlSegment(company_ifric_id)}`, { headers: registryHeaders });
            
            if(checkLastCertificate.data.length > 0) {
              const verifyLastCertificate = await axios.post(`${this.icidServiceUrl}/certificate/verify-company-certificate`,{
                certificate_data: checkLastCertificate.data[0].certificate_data,
                company_ifric_id,
              }, {
                headers: {
                  'Content-Type': 'application/json'
                }
              });
              
              if(verifyLastCertificate.data.valid) {
                return {
                  success: true,
                  status: 201,
                  message: 'Company Verified'
                };
              }
            } else {
                return {
                  success: false,
                  status: 400,
                  message: 'no certificates found for the company'
                };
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

  async generateAssetCertificate(company_ifric_id: string, asset_ifric_id: string, user_email: string, expiry: Date, req: Request) {
    try {
      const registryHeaders = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': req.headers['authorization']
      };

      // check whether the last created certificate is valid or expired or not
      //in get asset certificate we are verifiying the company cert
      const checkLastCertificate = await axios.get(`${this.ifxPlatformUrl}/certificate/get-asset-certificate?asset_ifric_id=${asset_ifric_id}&company_ifric_id=${company_ifric_id}`,{headers: registryHeaders});
      console.log("checkLastCertificate", checkLastCertificate.data)
      if(checkLastCertificate.data.length > 0) {
        const verifyLastCertificate = await axios.post(`${this.icidServiceUrl}/certificate/verify-asset-certificate`,{
          certificate_data: checkLastCertificate.data[0].certificate_data,
          asset_ifric_id,
        }, {
          headers: {
            'Content-Type': 'application/json'
          }
        });
        console.log("verifyLastCertificate", verifyLastCertificate.data)
        if(verifyLastCertificate.data.valid) {
          return {
            success: false,
            status: 400,
            message: 'Cannot create more than one active certificate'
          };
        }
      }
      // check whether the user is admin for DPP
      const getUserDetails = await axios.get(`${this.ifricRegistryUrl}/auth/get-user-details`,{
        params: {
          user_email,
          company_ifric_id
        }, 
        headers: registryHeaders
      })
  
      if(getUserDetails.data.length > 0) {
        const getProductDetails = await axios.get(`${this.ifricRegistryUrl}/auth/get-user-specific-product-access`,{
          params: {
            product_name: 'DPP Creator',
            user_id: getUserDetails.data[0]._id
          },
          headers: registryHeaders
        });
  
        if(getProductDetails.data.length) {
          const userProductAccessGroup = await axios.get(`${this.ifricRegistryUrl}/auth/get-access-group/${getProductDetails.data[0].access_group_id}`, {headers: registryHeaders});
          if(userProductAccessGroup.data && userProductAccessGroup.data.group_name !== 'admin') {
            return {
              "success": false,
              "status": 422,
              "message": "User is not admin for DPP to have access to create certificate"
            }
          }
        } else {
          return {
            "success": false,
            "status": 422,
            "message": "User is not admin for DPP to have access to create certificate"
          }
        }
      } else {
        throw new HttpException("No user found with the provided mailId", HttpStatus.NOT_FOUND);
      }

      const response = await axios.post(`${this.ifxPlatformUrl}/certificate/create-asset-certificate`,{
        asset_ifric_id,
        expiry,
      }, {
        headers: registryHeaders
      });

      return response.data;
    } catch(err) {
      if (err instanceof HttpException) {
        throw err;
      } else if (err.response) {
        throw new HttpException(upstreamMessage(err), err.response.status);
      } else {
        throw new HttpException(err.message, HttpStatus.NOT_FOUND);
      }
    }
  }

  async getAssetCertificates(asset_ifric_id: string, company_ifric_id: string, req: Request) {
    try {
      const ifxHeaders = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': req.headers['authorization']
      };

      const response = await axios.get(`${this.ifxPlatformUrl}/certificate/get-asset-certificate`,
        {
          params: {
            asset_ifric_id: asset_ifric_id,
            company_ifric_id: company_ifric_id
          },  
          headers: ifxHeaders
        }
      );
      console.log("response ",response.data);
      return response.data;
    } catch (err: any) {
      if (err instanceof HttpException) {
        throw err;
      } else if (err.response) {
        throw new HttpException(upstreamMessage(err), err.response.status);
      } else {
        throw new HttpException(err.message, HttpStatus.NOT_FOUND);
      }
    }
  }

  async verifyAssetCertificate(asset_ifric_id: string, company_ifric_id:string, req :Request) {
    try {
      const ifxHeaders = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': req.headers['authorization']
      };
      
      const checkLastCertificate = await axios.get(`${this.ifxPlatformUrl}/certificate/get-asset-certificate`,
        {
          params: {
            asset_ifric_id: asset_ifric_id,
            company_ifric_id: company_ifric_id
          },  
          headers: ifxHeaders
        }
      );
      console.log("checkLastCertificate", checkLastCertificate.data)
      if(checkLastCertificate.data.length > 0) {
        const verifyLastCertificate = await axios.post(`${this.icidServiceUrl}/certificate/verify-asset-certificate`,{
          certificate_data: checkLastCertificate.data[0].certificate_data,
          asset_ifric_id,
        }, {
          headers: {
            'Content-Type': 'application/json'
          }
        });
        console.log("verifyLastCertificate", verifyLastCertificate.data)
        if(verifyLastCertificate.data.valid) {
          return verifyLastCertificate.data;
        }
      } else {
        return {
          success: false,
          status: 404,
          message: 'Asset Certificates not found'
        };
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
}
