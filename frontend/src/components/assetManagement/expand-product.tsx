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


import React, { useState } from "react";
import "@/styles/sync-dialog.css";
import { useTranslation } from "next-i18next";

interface ExpandableProductProps {
  products: string[];
  activeTab?: string;
}

const ExpandableProduct: React.FC<ExpandableProductProps> = ({
  products,
  activeTab,
}) => {
  const [expanded, setExpanded] = useState(false);

  const displayedProducts = expanded ? products : products.slice(0, 5);

  const toggleExpand = () => setExpanded((prev) => !prev);
  const {t} = useTranslation("overview")

  return (
    <div className="expandable-serials-block">
      <div className="serials-header">
        <div>{t("selected_products")}</div>
      </div>

      <div className="serials-list">
        {displayedProducts.map((product_name, idx) => (
          <div key={idx} className="serial-item">
            <span className="serial-name">{product_name}</span>
          </div>
        ))}
      </div>

      {products.length > 5 && (
        <div className="expand-toggle" onClick={toggleExpand}>
          {expanded ? t("hide") : `+5 ${t("more")}`}
        </div>
      )}
    </div>
  );
};

export default ExpandableProduct;
