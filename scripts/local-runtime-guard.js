/* Frontend boundary: all browser data reads stay local; no submissions or telemetry. */
(()=>{
 const paths=new Set(__LOCAL_PATHS__);
 const allowed=(url,method='GET')=>{const u=new URL(url,location.href);return u.origin===location.origin&&paths.has(u.pathname)&&['GET','HEAD'].includes(String(method).toUpperCase())};
 const originalFetch=window.fetch.bind(window);
 window.fetch=(input,init={})=>{const url=input instanceof Request?input.url:input;const method=init.method||(input instanceof Request?input.method:'GET');return allowed(url,method)?originalFetch(input,init):Promise.reject(new TypeError('External/service request disabled in local frontend'))};
 const open=XMLHttpRequest.prototype.open;
 XMLHttpRequest.prototype.open=function(method,url,...args){if(!allowed(url,method))throw new TypeError('External/service request disabled');return open.call(this,method,url,...args)};
 if(navigator.sendBeacon)navigator.sendBeacon=()=>false;
 for(const key of ['WebSocket','EventSource'])window[key]=class{constructor(){throw new TypeError('Service connections disabled')}};
 document.addEventListener('submit',e=>e.preventDefault(),true);
})();
