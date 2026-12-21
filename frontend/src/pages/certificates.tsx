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

import React, { useState, useEffect } from "react";
import { TabView, TabPanel } from "primereact/tabview";
import { Message } from "primereact/message";
import Certificates from "@/components/certificates/company";
import AssetsTab from "@/components/certificates/asset";
import Sidebar from "@/components/navBar/sidebar";
import Navbar from "@/components/navBar/navbar";
import { useRouter } from "next/router";
import { BiBuildings } from "react-icons/bi";
import Footer from "@/components/navBar/footer"

const CertificatesPage: React.FC = () => {
  const [assetIfricId, setAssetIfricId] = useState<string | null>(null);
  const [isClientReady, setIsClientReady] = useState(false);
  const [certificateActiveTab, setCertificateActiveTab] = useState(0);
  const router = useRouter();

  useEffect(() => {
    if (router.query.asset_ifric_id) {
      setAssetIfricId(router.query.asset_ifric_id as string);
      setCertificateActiveTab(1);
    } else {
      setCertificateActiveTab(0);
    }
    setIsClientReady(true);
  }, [router.query]);

  const companyInfoText =
    "An active company certificate authorizes the company to actively participate in data contracts and sharing features.";
  const assetInfoText =
    "An active asset certificate allows the asset to participate in dataspace, secures data transfer and communication between assets with a digital signature.";

  if (!isClientReady) {
    return null;
  }

  return (
    <div className="flex">
        <Sidebar />
      <div className='main_content_wrapper'>
        <div className='navbar-wrapper mt-4'>
          <Navbar navHeader="Certificates" />
        </div>
       
        <div className="overflow_y_auto">
        <div className="dashboard-container ">
          <div className={`certificates-container ${assetIfricId ? "" : ""}`}>
            <div className="certificates-content-wrapper">
              <TabView
                className="certificates-tabview spaced-tabs"
                activeIndex={certificateActiveTab}
                onTabChange={(e) => setCertificateActiveTab(e.index)}
              >
                <TabPanel
                  header={
                    <span className="tab-header">
                      <BiBuildings className="mr-2" style={{fontSize:"30px"}}/>
                      <span>Company</span>
                    </span>
                  }
                  className="spaced-tab-panel"
                >
                  <Message
                    severity="info"
                    text={companyInfoText}
                    className="mb-3 ml-5"
                  />
                  <Certificates />
                </TabPanel>
                <TabPanel
                  header={
                    <span className="tab-header">
                      <i className="pi pi-box"></i>
                      <span>Assets</span>
                    </span>
                  }
                  className="spaced-tab-panel"
                >
                  <Message
                    severity="info"
                    text={assetInfoText}
                    className="mb-3 ml-5"
                  />
                  <AssetsTab assetIfricId={assetIfricId} />
                </TabPanel>
              </TabView>
            </div>
          </div>
        </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default CertificatesPage;
