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


import axios from "axios";
import api from "./jwt";
import { updatePopupVisible } from './update-popup';

const FACTORY_BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_API_URL;


export const generateAssetCertificate = async (assetData: {
  asset_ifric_id: string;
  expiry: string;
  user_email:string,
  company_ifric_id:string
}) => {
  try {
    const response = await api.post(
      `${FACTORY_BACKEND_URL}/certificate/create-asset-certificate`,
      assetData,
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
    
    return response.data;
  } catch (error:any) {
    if (error?.response && error?.response?.status === 401) {
      updatePopupVisible(true);
    } else {
      throw new Error(error.response?.data?.message || "Error generating certificate");
    }
  }
};


export const fetchAssetCertificates = async (assetIfricId: string, companyIfricId: string) => {
  try {   
    const response = await api.get(
      `${FACTORY_BACKEND_URL}/certificate/get-asset-certificates`,
      {
        params: {
          asset_ifric_id: assetIfricId,
          company_ifric_id: companyIfricId
        }
      }
    );
    console.log("response.data in asset cert", response.data);
    
    return response.data;
  } catch (error:any) {
    if (error?.response && error?.response?.status === 401) {
      updatePopupVisible(true);
    } else {
      throw new Error(error.response?.data?.message || "Error fetching certificates");
    }
  }
};


export const fetchCompanyCertificates = async (companyId: string) => {
  try {
    return await api.get(`${FACTORY_BACKEND_URL}/certificate/get-company-certificates/${companyId}`);
  } catch (error:any) {
    if (error?.response && error?.response?.status === 401) {
      updatePopupVisible(true);
    } else {
      throw new Error(error.response?.data?.message || "Error fetching certificates");
    }
  }
};

export const generateCompanyCertificate = async (generateCertificateData: Record<string, any>) => {
  try {
    return await api.post(`${FACTORY_BACKEND_URL}/certificate/create-company-certificate`, generateCertificateData);
  } catch (error:any) {
    if (error?.response && error?.response?.status === 401) {
      updatePopupVisible(true);
    } else {
      throw new Error(error.response?.data?.message || "Error generating certificate");
    }
  }
};

