"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.routes = void 0;
const layout_component_1 = require("../layout/layout.component");
const onlineLink_component_1 = require("../pages/onlineLink/onlineLink.component");
const tradeEmu_component_1 = require("../pages/tradeEmu/tradeEmu.component");
const emulatorLink_component_1 = require("../pages/emulatorLink/emulatorLink.component");
const emulatorOnlineLink_component_1 = require("../pages/emulatorOnlineLink/emulatorOnlineLink.component");
const awOnlineLink_component_1 = require("../pages/awOnlineLink/awOnlineLink.component");
exports.routes = [
    {
        path: '',
        component: layout_component_1.LayoutComponent, // persistent sidebar
        children: [
            { path: '', redirectTo: 'onlineLink', pathMatch: 'full' },
            { path: 'onlineLink', component: onlineLink_component_1.OnlineLinkComponent },
            { path: 'tradeEmu', component: tradeEmu_component_1.TradeEmuComponent },
            { path: 'emulatorLink', component: emulatorLink_component_1.EmulatorLinkComponent },
            { path: 'emulatorOnlineLink', component: emulatorOnlineLink_component_1.EmulatorOnlineLinkComponent },
            { path: 'advanceWarsLink', component: awOnlineLink_component_1.AwOnlineLinkComponent },
        ]
    }
];
