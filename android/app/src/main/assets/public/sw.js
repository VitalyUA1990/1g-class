/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "864d3705df73abec4bfc86d7e2ee36a2"
  }, {
    "url": "pwa-512x512.png",
    "revision": "2f878ba9cbf7bbf7683ff5b9b8c561e4"
  }, {
    "url": "pwa-192x192.png",
    "revision": "1b3f24dd47e981ccebe3e78fdd557c2f"
  }, {
    "url": "index.html",
    "revision": "76595bc2be060d1e8aa6d28440673946"
  }, {
    "url": "icon.svg",
    "revision": "3cfcd829108022aa93e458527ad33e57"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "3b24c02d7753bcc0d6d4cd0ece71effc"
  }, {
    "url": "assets/web-Px6zxjYj.js",
    "revision": null
  }, {
    "url": "assets/web-DWFQ_dil.js",
    "revision": null
  }, {
    "url": "assets/subject_ukrainian_bukvar_1797090680395-BEzgR9kt.jpg",
    "revision": null
  }, {
    "url": "assets/subject_nature_ukraine_1797090680699-J_res90G.jpg",
    "revision": null
  }, {
    "url": "assets/subject_math_abacus_1797090680699-Dcv_FG5V.jpg",
    "revision": null
  }, {
    "url": "assets/pdf.worker.min-CIqJB0yW.mjs",
    "revision": null
  }, {
    "url": "assets/index-D1IGR7Y_.css",
    "revision": null
  }, {
    "url": "assets/index-BYCk59v0.js",
    "revision": null
  }, {
    "url": "assets/aistudio/image_a22981ed.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_5ac147e8.png",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "3b24c02d7753bcc0d6d4cd0ece71effc"
  }, {
    "url": "icon.svg",
    "revision": "3cfcd829108022aa93e458527ad33e57"
  }, {
    "url": "pwa-192x192.png",
    "revision": "1b3f24dd47e981ccebe3e78fdd557c2f"
  }, {
    "url": "pwa-512x512.png",
    "revision": "2f878ba9cbf7bbf7683ff5b9b8c561e4"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "864d3705df73abec4bfc86d7e2ee36a2"
  }, {
    "url": "manifest.webmanifest",
    "revision": "1b21b1bea43ccb189f5db05330afe9f7"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/\.pdf$/i, new workbox.CacheFirst({
    "cacheName": "textbooks-pdf-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 20,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
