"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SidebarComponent = void 0;
const core_1 = require("@angular/core");
const router_1 = require("@angular/router");
// Whether this client was opened from the GB Link launcher (?from=gblink-launcher).
// Captured at module load — before Angular's router runs its initial navigation,
// which strips the query param from the URL. We also remember it in sessionStorage
// so the state survives page reloads (the URL no longer carries ?from by then).
// sessionStorage is per-tab and clears when the tab closes, so a fresh tab opened
// straight to Celio won't show the button.
const FROM_LAUNCHER = (() => {
    const KEY = 'gblink-from-launcher';
    try {
        const fromUrl = new URLSearchParams(window.location.search).get('from') === 'gblink-launcher';
        if (fromUrl)
            sessionStorage.setItem(KEY, '1');
        return fromUrl || sessionStorage.getItem(KEY) === '1';
    }
    catch {
        return new URLSearchParams(window.location.search).get('from') === 'gblink-launcher';
    }
})();
let SidebarComponent = class SidebarComponent {
    constructor() {
        // When this client was opened from the GB Link launcher (?from=gblink-launcher),
        // show a "Return to Launcher" sidebar item so users can hop back to it.
        this.launcherUrl = 'https://launcher.gblink.io';
        this.fromLauncher = FROM_LAUNCHER;
    }
};
exports.SidebarComponent = SidebarComponent;
exports.SidebarComponent = SidebarComponent = __decorate([
    (0, core_1.Component)({
        selector: 'app-sidebar',
        standalone: true,
        imports: [router_1.RouterLink, router_1.RouterLinkActive],
        templateUrl: './sidebar.component.html'
    })
], SidebarComponent);
