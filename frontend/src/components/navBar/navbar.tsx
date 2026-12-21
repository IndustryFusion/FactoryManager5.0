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

import { useTranslation } from "next-i18next";
import { BreadCrumb } from "primereact/breadcrumb";
import "../../styles/navbar.css";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { getAccessGroup } from "@/utility/indexed-db";
import Image from "next/image";
import Link from "next/link";
import { Message } from "primereact/message";
import { Button } from "primereact/button";
import { getCompanyDetailsById } from "@/utility/auth";
import { Toast } from "primereact/toast";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/redux/store";
import { getUserDetails } from "@/utility/auth";
import Alerts from "@/components/alert/alerts"
import Language from "./language";
import ProfileMenu from "./profile-menu";

import { ReactNode } from "react";

import { notifyError } from "@/utility/global-toast";
import { logHandledError } from "@/utility/log";
type NavbarProps = {
  navHeader?: string | ReactNode;
  previousRoute?: {
    path: string;
    label: string;
  };
};
type UserData = {
  user_name: string;
  company_id: string;
  company_name: string;
  user_image: string
};

type BreadcrumbItem = {
  label: string;
  url?: string;
  className?: string;
  command?: (event: any) => void;
};

const Navbar: React.FC<NavbarProps> = ({ navHeader, previousRoute }) => {
  const userInfo = useSelector((state: RootState) => state.factoryUserSlice);
  const { t } = useTranslation(["navigation"]);
  const [profileDetail, setProfileDetail] = useState(false);
  const router = useRouter();
  const assetName = typeof router.query.asset === "string" ? router.query.asset : null;
  const [userData, setUserData] = useState<UserData>(userInfo);
  const toastRef = useRef(null);
  const [dropdownVisible, setDropdownVisible] = useState(false);

  useEffect(() => {
    const handleRouteChangeStart = () => {
      sessionStorage.setItem("previousPath", window.location.pathname);
    };
    router.events.on("routeChangeStart", handleRouteChangeStart);
    return () => {
      router.events.off("routeChangeStart", handleRouteChangeStart);
    };
  }, [router]);

  const fetchUserData = async () => {
    try {
      const data = await getAccessGroup();
      if (data) {
        const initialUserData: UserData = {
          user_name: data.user_name,
          company_id: data.company_ifric_id,
          company_name: "",
          user_image: ""
        };

        setUserData(initialUserData);

        const companyDetails = await fetchCompanyDetails(data.company_ifric_id);
        
        const dataToSend = {
          user_email: companyDetails.email,
          company_ifric_id: companyDetails.company_ifric_id,
        };

        const response = await getUserDetails(dataToSend);

        if(Object.keys(companyDetails).length) {
          setUserData((prevState) => ({
            ...prevState!,
            company_name: companyDetails.company_name,
            user_image: response?.data?.[0]?.user_image ?? ""
          }));
        }
      }
    } catch (error) {
      logHandledError("Failed to fetch user data:", error);
      notifyError(t('toast:error'), error, t('toast:load_user_data_failed'));
    }
  };

  const fetchCompanyDetails = async (companyIfricId: string) => {
    try {
      const response = await getCompanyDetailsById(companyIfricId);
      if (response?.data?.[0]) {
        return response.data[0];
      }
      return {};
    } catch (error) {
      logHandledError("Failed to fetch company details:", error);
      return {};
    }
  };

  useEffect(() => {
    fetchUserData();
  }, [userInfo]);

  const fullPath = router.asPath;
  const previousPath =
  typeof window !== "undefined"
    ? sessionStorage.getItem("previousPath")
    : null;

  const breadcrumbItems = generateBreadcrumbItems();
  const showBackButton = breadcrumbItems.length >= 2;
  let localNavHeader = navHeader;

  if (router.pathname === "/factory-site/dashboard" && assetName) {
     localNavHeader = "Asset Details";
  }
  const handleBackClick = () => {
    router.back();
  };

  const home = router.pathname === "/dashboard" ? undefined : {
  label: "",
  url: "/factory-site/factory-overview",
  template: () => (
    <div className="flex gap-1 align-items-center">
      {showBackButton && (
        <Button
          icon="pi pi-angle-double-left"
          onClick={handleBackClick}
          className="p-button-text p-button-rounded p-button-secondary -ml-3"
          style={{ color: "#6c757d", padding: "0px 2px 0px 12px", height: "auto", width: "fit-content" }}
          aria-label="Go back"
        />
      )}
      <Button
        className="p-button-text p-button-rounded"
        onClick={() => router.push("/factory-site/factory-overview")}
        style={{ padding: 0 }}
      >
        <Image
          src="/bread-crum/home_icon.svg"
          alt="Home"
          width={18}
          height={17}
        />
      </Button>
    </div>
  ),
};


  function generateBreadcrumbItems(): BreadcrumbItem[] {
    const createLastItem = (label: string): BreadcrumbItem => ({
      label,
      className: "current-page",
      command: (event: any) => {
        event.originalEvent.preventDefault();
        event.originalEvent.stopPropagation();
      },
    });
     
    // The factory id is whatever follows these routes, not a particular URN
    // shape. Matching `urn:ngsi-ld:factories:` made the breadcrumbs vanish
    // silently for any id minted differently.
    const FACTORY_ROUTES = [
      '/factory-site/factory-shopfloor/',
      '/factory-site/factory-management/',
    ];

    const getUrnId = (path: string) => {
      const route = FACTORY_ROUTES.find((prefix) => path.startsWith(prefix));
      if (!route) return '';
      // Only the id segment — a trailing sub-path is not part of it.
      return path.slice(route.length).split('/')[0];
    };

    const isFactoryRoute = (path: string, route: string) =>
      path.startsWith(route) && path.slice(route.length).length > 0;

    const currentUrnId = getUrnId(fullPath);
    if (
      fullPath.startsWith("/factory-site/dashboard") &&
      fullPath.includes("asset=") &&
      previousPath?.startsWith("/asset-management")
    ) {
      return [
        {
          label: t("navbar.breadcrumb.asset_management"),
          url: "/asset-management",
        },
        createLastItem(assetName as string),
      ];
    }

    // Route-specific breadcrumbs with dynamic URN handling
    if (isFactoryRoute(fullPath, '/factory-site/factory-shopfloor/')) {
      return [
        { 
          label: t("navbar.breadcrumb.factory_flow"), 
          url: `/factory-site/factory-management/${currentUrnId}`
        },
        createLastItem("Pick List")
      ];
    }

    if(fullPath.startsWith('/binding/create')){
    return[
      { 
        label: t("navbar.breadcrumb.binding_request"), 
        url: "/binding-request"
      },
      createLastItem("Create Binding")
    ]
    }

    if(fullPath.startsWith('/binding/')){
      return[
        { 
          label: t("navbar.breadcrumb.binding_manager"), 
          url: "/binding-manager"
        },
        createLastItem("Binding")
      ]
      }
      if(fullPath.startsWith('/contract/')){
        return[
          { 
            label: t("navbar.breadcrumb.contract_manager"), 
            url: "/contract-manager"
          },
          createLastItem("Contract")
        ]
      }

    if (isFactoryRoute(fullPath, '/factory-site/factory-management/')) {
      return [
        {
          label: t("navbar.breadcrumb.factory_site"),
          url: "/factory-site/factory-overview",
        },
        {
          label: t("navbar.breadcrumb.factory_flow"),
          className: "current-page",
          command: (event: any) => {
            event.originalEvent.preventDefault();
            event.originalEvent.stopPropagation();
          },
        },
      ];
       }
    // Route-specific breadcrumbs
    const routeBreadcrumbs: Record<string, BreadcrumbItem[]> = {
      "/factory-site/factory-overview": [
        { label: t("navbar.breadcrumb.factory_site"), url: "/factory-overview" }
      ], // No breadcrumb for this route
      "/factory-site/dashboard": [
        { label: t("navbar.breadcrumb.data_viewer"), }
      ],
      "/asset-management": [
        { label: t("navbar.breadcrumb.asset_management"), url: "#" }
      ],
      "/certificates": [
        { label: t("navbar.breadcrumb.certificate"), url: "#" }
      ],
      "/contract-manager": [
        { label: t("navbar.breadcrumb.contract_manager"), url: "#" }
      ],
      "/add-contract": [
        { label: t("navbar.breadcrumb.contract_manager"), url: "/contract-manager" },
        createLastItem("Add Contract")
      ],
       "/binding-manager": [
        { label: t("navbar.breadcrumb.binding_manager"), url: "#" }
      ],
      "/create-binding": [
        { label: t("navbar.breadcrumb.binding_manager"), url: "/binding-manager" },
        createLastItem("Create Binding")
      ],
      "/binding-request": [
        { label: t("navbar.breadcrumb.binding_request"), url: "#" }
      ]

    };

    // Get the matching route configuration
    let items = [...(routeBreadcrumbs[fullPath] || [])];

    // If no exact match, check for partial matches
    if (!routeBreadcrumbs[fullPath]) {
      for (const route in routeBreadcrumbs) {
        if (fullPath.startsWith(route)) {
          items = [...routeBreadcrumbs[route]];
          break;
        }
      }
    }

    // Make the last item non-clickable
    if (items.length > 0) {
      const lastItem = items[items.length - 1];
      items[items.length - 1] = createLastItem(lastItem.label);
    }

    return items;
  }

  const handleLocalization = async (lang: string) => {
        await router.push(router.asPath, undefined, { locale: lang });
        setDropdownVisible(false);
    };


  return (
    <>
      <Toast ref={toastRef} />
      <div className="flex gap-3 align-items-center asset-overview-header justify-content-between">
        <div className="flex justify-content-between">
          <div className="flex align-items-center">
            <div>
              <h2 className="nav-header">{localNavHeader}</h2>         
                <BreadCrumb
                  model={breadcrumbItems}
                  home={home}
                  separatorIcon={
                    <Image
                      src="/arrow-right-grey.svg"  
                      alt="separator"
                      width={14}
                      height={14}
                    />
                  }
                  className={`nav-breadcrumb p-0 border-none bg-transparent ${
                    breadcrumbItems.length < 2 ? "mt-2" : ""
                  }`}
                />
            </div>
          </div>
        </div>
        <div className="flex gap-1 nav-items">
          {/* //just commneted out the language fetaures just for now since we will add more translation in future */}
          {/* <div className="language-dropdown">
            <Language />
          </div> */}
          <Button
            icon={<Image src="/navbar/dashboard_icon.svg" width={20} height={20} alt="Dashboard Icon"/>}
            onClick={() => router.push("/factory-site/dashboard")}
            className="nav_icon_button"
            tooltip={t("navbar.dashboard")}
            tooltipOptions={{ position: 'bottom' }}
            style={{ color: '#6c757d' }}
          />
          <Button
            icon={<Image src="/navbar/tour_icon.svg" width={20} height={20} alt="Dashboard Icon"/>}
            className="nav_icon_button"
            tooltip={t("navbar.enable_guide")}
            tooltipOptions={{ position: 'bottom' }}
            style={{ color: '#6c757d' }}
          />
          <Button
            icon={<Image src="/navbar/asset_icon.svg" width={20} height={20} alt="Asset Management Icon"/>}
            onClick={() => router.push("/asset-management")}
            className="nav_icon_button"
            tooltip={t("navbar.asset_management")}
            tooltipOptions={{ position: 'bottom' }}
            style={{ color: '#6c757d' }}
          />
          <Alerts/>

          <div className="auth_localization_wrapper"
                    onMouseLeave={() => setDropdownVisible(false)}>
                    <div className="nav_localization_widget">
                        <Button className="nav_icon_button" onClick={() => setDropdownVisible(!dropdownVisible)}
                            tooltip={!dropdownVisible ? t("navbar.switch_language") : undefined}
                            tooltipOptions={{ event: 'hover', position: 'bottom', className: 'navbar_tooltip' }}
                            icon={<Image src="/navbar/globe_icon.svg" width={20} height={20} alt="Globe Icon"/>}
                        >
                        </Button>
                        <nav style={{ marginLeft: '-12px' }} className={`nav_localization_panel ${dropdownVisible ? 'current' : ''}`}>
                            <button
                                className={`nav_localization_btn ${router.locale === 'en' ? 'current' : ''}`}
                                onClick={() => handleLocalization('en')}>
                                English
                            </button>
                            <button
                                className={`nav_localization_btn ${router.locale === 'de' ? 'current' : ''}`}
                                onClick={() => handleLocalization('de')}>
                                Deutsch
                            </button>
                        </nav>
                    </div>
                </div>
          
          <div className="ml-3">
            <ProfileMenu />
          </div>
        </div>
      </div>
    </>
  );
};

export default Navbar;