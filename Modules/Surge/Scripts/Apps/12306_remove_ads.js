(function () {
  'use strict';
  const request = typeof $request === 'undefined' ? {} : $request;
  const headers = request.headers || {};
  const key = Object.keys(headers).find(k => k.toLowerCase() === 'operation-type');
  const operation = key ? String(headers[key]) : '';

  const blocked = new Set([
    'com.cars.otsmobile.integration.activityBanner',
    'com.cars.otsmobile.memberInfo.getMemberQa',
    'com.cars.otsmobile.newHomePage.initData',
    'com.cars.otsmobile.newHomePageBussData',
    'com.cars.otsmobile.paySuccBuss.bussEntryShow',
  ]);

  $done(blocked.has(operation) ? { abort: true } : {});
})();
