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

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { FactorySiteService } from './endpoints/factory-site/factory-site.service';
import { ShopFloorService } from './endpoints/shop-floor/shop-floor.service';
import { AssetService } from './endpoints/asset/asset.service';
import { TokenService } from './endpoints/session/token.service';
import { replaceEntity } from './utils/ngsi-ld';

async function clearRelation() {
    const logger = new Logger('clearRelation');
    try {
        const app = await NestFactory.createApplicationContext(AppModule);
        const scorpioUrl = process.env.SCORPIO_URL;
        const factoryService = app.get(FactorySiteService);
        const shopFloorService = app.get(ShopFloorService);
        const assetService = app.get(AssetService);

        // The IFF service account from USERNAME / PASSWORD, cached in Redis and
        // renewed when expired, the same token the app itself uses.
        const token = await app.get(TokenService).getToken();
        const headers = {
            Authorization: 'Bearer ' + token,
            'Content-Type': 'application/ld+json',
            'Accept': 'application/ld+json'
        };

        // Clear ShopFloor Relation from Factory
        const factoryData = await factoryService.findAll(token);
        console.log('factoryData ',factoryData);
        for(let i = 0; i < factoryData.length; i++) {
            let eachFactory = factoryData[i];
            // NGSI-LD has no empty link: clearing a link removes the attribute.
            let hasShopFloorKey = Object.keys(eachFactory).find(key => key.includes("has"));
            if (hasShopFloorKey) delete eachFactory[hasShopFloorKey];
            await replaceEntity(scorpioUrl, eachFactory, headers);

            // Clear Asset Relation to ShopFloor For Each Factory
            const shopFloorData = await shopFloorService.findAll(eachFactory.id, token);
            for(let i = 0; i < shopFloorData.length; i++) {
                let eachShopFloor = shopFloorData[i];
                let hasAssetKey = Object.keys(eachShopFloor).find(key => key.includes("has"));
                if (hasAssetKey) delete eachShopFloor[hasAssetKey];
                await replaceEntity(scorpioUrl, eachShopFloor, headers);
            }
        }
        logger.log('Factory And ShopFloor Relations Deleted Successfully');

        //Clear Asset Relations
        const assetData = await assetService.getAssetData(token);
        console.log('assetData ',assetData);
        for(let i = 0; i < assetData.length; i++) {
            let eachAsset = assetData[i];
            Object.keys(eachAsset).forEach(key => {
                const first = Array.isArray(eachAsset[key]) ? eachAsset[key][0] : eachAsset[key];
                if(key.includes("has") && first?.type === 'Relationship') {
                    delete eachAsset[key];
                }
            })
            await replaceEntity(scorpioUrl, eachAsset, headers);
        }
        logger.log('Asset Relations Deleted Successfully');
        logger.log('Function Ran Successfully');
        await app.close();
    } catch(err) {
        logger.error(err);
    }
}

clearRelation().catch(err => {
    console.error('Seeding failed', err);
    process.exit(1);
});