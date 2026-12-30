// Local static CMS adapter: the frozen files contain the complete binary response.
const files = new Map();
export async function localCMSFetch(input, options) {
  const url = new URL(input, globalThis.location.origin);
  if (url.origin !== globalThis.location.origin || !url.pathname.endsWith(".framercms")) {
    throw new TypeError("Expected a same-origin static CMS file");
  }
  const range = url.searchParams.get("range");
  url.searchParams.delete("range");
  const key = url.href;
  let pending = files.get(key);
  if (!pending) {
    pending = fetch(key, options).then(async response => {
      if (!response.ok) return { response };
      return { bytes: new Uint8Array(await response.arrayBuffer()), headers: [...response.headers] };
    }).catch(error => { files.delete(key); throw error; });
    files.set(key, pending);
  }
  const file = await pending;
  if (!file.bytes) { files.delete(key); return file.response.clone(); }
  let bytes = file.bytes;
  if (range !== null) {
    const slices = range.split(",").map(part => {
      const match = /^(\d+)-(\d+)$/.exec(part);
      if (!match) throw new RangeError("Invalid CMS range");
      const from = Number(match[1]), to = Number(match[2]);
      if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from > to || to >= bytes.length) {
        throw new RangeError("CMS range outside frozen file");
      }
      return bytes.subarray(from, to + 1);
    });
    const joined = new Uint8Array(slices.reduce((size, slice) => size + slice.length, 0));
    let offset = 0;
    for (const slice of slices) { joined.set(slice, offset); offset += slice.length; }
    bytes = joined;
  }
  const headers = new Headers(file.headers);
  headers.delete("content-encoding");
  headers.delete("content-range");
  headers.set("content-length", String(bytes.length));
  return new Response(bytes.slice(), { status: 200, headers });
}

// Localize after binary decoding so frozen offsets and range lengths remain exact.
const mediaURLs = [["https://framerusercontent.com/images/ZEEsdkerEURR4XoqkU5osT4pgNY.jpg?scale-down-to=1024&width=1000&height=1500","/assets/vendor/framerusercontent.com/images/ZEEsdkerEURR4XoqkU5osT4pgNY__q-5da9a222741a.jpg"],["https://framerusercontent.com/images/zIbg74cR96LIvJHyOLFhJCsGlnk.jpg?scale-down-to=1024&width=5302&height=3508","/assets/vendor/framerusercontent.com/images/zIbg74cR96LIvJHyOLFhJCsGlnk__q-3061578becf0.jpg"],["https://framerusercontent.com/images/zIbg74cR96LIvJHyOLFhJCsGlnk.jpg?scale-down-to=2048&width=5302&height=3508","/assets/vendor/framerusercontent.com/images/zIbg74cR96LIvJHyOLFhJCsGlnk__q-4a9b1ea7a822.jpg"],["https://framerusercontent.com/images/zIbg74cR96LIvJHyOLFhJCsGlnk.jpg?scale-down-to=4096&width=5302&height=3508","/assets/vendor/framerusercontent.com/images/zIbg74cR96LIvJHyOLFhJCsGlnk__q-1220c1d360c3.jpg"],["https://framerusercontent.com/images/JhL0pVji6hhHt74VJE8ZtY0sIw.jpg?scale-down-to=1024&width=1168&height=1752","/assets/vendor/framerusercontent.com/images/JhL0pVji6hhHt74VJE8ZtY0sIw__q-90c77c1c9641.jpg"],["https://framerusercontent.com/images/zIbg74cR96LIvJHyOLFhJCsGlnk.jpg?scale-down-to=512&width=5302&height=3508","/assets/vendor/framerusercontent.com/images/zIbg74cR96LIvJHyOLFhJCsGlnk__q-8efc4b037110.jpg"],["https://framerusercontent.com/images/YEt8HPrnrF9xQfnCnynelHcrMk.jpg?scale-down-to=1024&width=736&height=1308","/assets/vendor/framerusercontent.com/images/YEt8HPrnrF9xQfnCnynelHcrMk__q-7c0af70e42c6.jpg"],["https://framerusercontent.com/images/xkNpEnvyc1ht9B8DyaYDaXfHc.jpg?scale-down-to=1024&width=1440&height=1800","/assets/vendor/framerusercontent.com/images/xkNpEnvyc1ht9B8DyaYDaXfHc__q-5e1932f92735.jpg"],["https://framerusercontent.com/images/3Q1xPVxvrDXP0RgwZJ9Bm0f14.jpg?scale-down-to=1024&width=868&height=1300","/assets/vendor/framerusercontent.com/images/3Q1xPVxvrDXP0RgwZJ9Bm0f14__q-2ef0a1971dc8.jpg"],["https://framerusercontent.com/images/8prWkSiH9nkTk1ckq6dnzgA5c.jpg?scale-down-to=1024&width=735&height=1105","/assets/vendor/framerusercontent.com/images/8prWkSiH9nkTk1ckq6dnzgA5c__q-f27efff7be79.jpg"],["https://framerusercontent.com/images/FVpVbNfFuzx10mKoZUI4PfhYKlU.jpg?scale-down-to=512&width=736&height=736","/assets/vendor/framerusercontent.com/images/FVpVbNfFuzx10mKoZUI4PfhYKlU__q-ee3ad1e14778.jpg"],["https://framerusercontent.com/images/KCzm0kAQNyyCC3T1hKbmnOAdzeA.jpg?scale-down-to=512&width=736&height=736","/assets/vendor/framerusercontent.com/images/KCzm0kAQNyyCC3T1hKbmnOAdzeA__q-ee3ad1e14778.jpg"],["https://framerusercontent.com/images/cDCDqlh13atQwggG9AQdnVX5LV4.jpg?scale-down-to=512&width=736&height=736","/assets/vendor/framerusercontent.com/images/cDCDqlh13atQwggG9AQdnVX5LV4__q-ee3ad1e14778.jpg"],["https://framerusercontent.com/images/zOuOQF0Og3OmxXq6RnmWXTMVDvg.jpg?scale-down-to=512&width=736&height=736","/assets/vendor/framerusercontent.com/images/zOuOQF0Og3OmxXq6RnmWXTMVDvg__q-ee3ad1e14778.jpg"],["https://framerusercontent.com/images/CFhBXej5lNXb1RLjGPWxJrmc6Y.jpg?scale-down-to=512&width=736&height=491","/assets/vendor/framerusercontent.com/images/CFhBXej5lNXb1RLjGPWxJrmc6Y__q-7eb74e022c2c.jpg"],["https://framerusercontent.com/images/ZNoy2EuBZPp3LFK6Cq0JbqCE.png?scale-down-to=1024&width=1672&height=941","/assets/vendor/framerusercontent.com/images/ZNoy2EuBZPp3LFK6Cq0JbqCE__q-506f04cb302a.png"],["https://framerusercontent.com/images/hbnbTgss2QugxRu7m0E0rmBo.jpg?scale-down-to=1024&width=736&height=1104","/assets/vendor/framerusercontent.com/images/hbnbTgss2QugxRu7m0E0rmBo__q-ccd7e43b8123.jpg"],["https://framerusercontent.com/images/ZNoy2EuBZPp3LFK6Cq0JbqCE.png?scale-down-to=512&width=1672&height=941","/assets/vendor/framerusercontent.com/images/ZNoy2EuBZPp3LFK6Cq0JbqCE__q-6e2b459508be.png"],["https://framerusercontent.com/images/UVEWsJceJxKkIFUPxIXy5QBU.jpg?scale-down-to=512&width=736&height=414","/assets/vendor/framerusercontent.com/images/UVEWsJceJxKkIFUPxIXy5QBU__q-569c24404084.jpg"],["https://framerusercontent.com/images/ZEEsdkerEURR4XoqkU5osT4pgNY.jpg?width=1000&height=1500","/assets/vendor/framerusercontent.com/images/ZEEsdkerEURR4XoqkU5osT4pgNY__q-273a7582f6bb.jpg"],["https://framerusercontent.com/images/zIbg74cR96LIvJHyOLFhJCsGlnk.jpg?width=5302&height=3508","/assets/vendor/framerusercontent.com/images/zIbg74cR96LIvJHyOLFhJCsGlnk__q-ed2aa7ef844b.jpg"],["https://framerusercontent.com/images/JhL0pVji6hhHt74VJE8ZtY0sIw.jpg?width=1168&height=1752","/assets/vendor/framerusercontent.com/images/JhL0pVji6hhHt74VJE8ZtY0sIw__q-02818c2db7e8.jpg"],["https://framerusercontent.com/images/FVpVbNfFuzx10mKoZUI4PfhYKlU.jpg?width=736&height=736","/assets/vendor/framerusercontent.com/images/FVpVbNfFuzx10mKoZUI4PfhYKlU__q-f2637e27f525.jpg"],["https://framerusercontent.com/images/KCzm0kAQNyyCC3T1hKbmnOAdzeA.jpg?width=736&height=736","/assets/vendor/framerusercontent.com/images/KCzm0kAQNyyCC3T1hKbmnOAdzeA__q-f2637e27f525.jpg"],["https://framerusercontent.com/images/UAN1Ro9TYbrSswk5vu91ks9cS48.jpg?width=735&height=736","/assets/vendor/framerusercontent.com/images/UAN1Ro9TYbrSswk5vu91ks9cS48__q-16ca45a18844.jpg"],["https://framerusercontent.com/images/YEt8HPrnrF9xQfnCnynelHcrMk.jpg?width=736&height=1308","/assets/vendor/framerusercontent.com/images/YEt8HPrnrF9xQfnCnynelHcrMk__q-2a56d15e9595.jpg"],["https://framerusercontent.com/images/cDCDqlh13atQwggG9AQdnVX5LV4.jpg?width=736&height=736","/assets/vendor/framerusercontent.com/images/cDCDqlh13atQwggG9AQdnVX5LV4__q-f2637e27f525.jpg"],["https://framerusercontent.com/images/xkNpEnvyc1ht9B8DyaYDaXfHc.jpg?width=1440&height=1800","/assets/vendor/framerusercontent.com/images/xkNpEnvyc1ht9B8DyaYDaXfHc__q-d2f25be4c78e.jpg"],["https://framerusercontent.com/images/zOuOQF0Og3OmxXq6RnmWXTMVDvg.jpg?width=736&height=736","/assets/vendor/framerusercontent.com/images/zOuOQF0Og3OmxXq6RnmWXTMVDvg__q-f2637e27f525.jpg"],["https://framerusercontent.com/images/34j87Vk7SMXMumMpR1UlxAyNbw.jpg?width=474&height=671","/assets/vendor/framerusercontent.com/images/34j87Vk7SMXMumMpR1UlxAyNbw__q-6bb29b4a1f03.jpg"],["https://framerusercontent.com/images/3Q1xPVxvrDXP0RgwZJ9Bm0f14.jpg?width=868&height=1300","/assets/vendor/framerusercontent.com/images/3Q1xPVxvrDXP0RgwZJ9Bm0f14__q-88314118916a.jpg"],["https://framerusercontent.com/images/8prWkSiH9nkTk1ckq6dnzgA5c.jpg?width=735&height=1105","/assets/vendor/framerusercontent.com/images/8prWkSiH9nkTk1ckq6dnzgA5c__q-39b2c1564945.jpg"],["https://framerusercontent.com/images/CFhBXej5lNXb1RLjGPWxJrmc6Y.jpg?width=736&height=491","/assets/vendor/framerusercontent.com/images/CFhBXej5lNXb1RLjGPWxJrmc6Y__q-80408819e70e.jpg"],["https://framerusercontent.com/images/ITAy2bggaZndTgVGEXc5Z7aMDc.jpg?width=736&height=981","/assets/vendor/framerusercontent.com/images/ITAy2bggaZndTgVGEXc5Z7aMDc__q-c7dd85d9d0ba.jpg"],["https://framerusercontent.com/images/Jb7vOX3tSml5VRXGKKIvUI5M8k.jpg?width=700&height=933","/assets/vendor/framerusercontent.com/images/Jb7vOX3tSml5VRXGKKIvUI5M8k__q-ab166058fbf6.jpg"],["https://framerusercontent.com/images/sxutN3G7ROcfTKjZJLcFkJWxDY.jpg?width=736&height=920","/assets/vendor/framerusercontent.com/images/sxutN3G7ROcfTKjZJLcFkJWxDY__q-6cf59b31664e.jpg"],["https://framerusercontent.com/images/DcixPfFIZTFIFOybZTXerepOw.jpg?width=700&height=875","/assets/vendor/framerusercontent.com/images/DcixPfFIZTFIFOybZTXerepOw__q-2cfa4a805958.jpg"],["https://framerusercontent.com/images/ZNoy2EuBZPp3LFK6Cq0JbqCE.png?width=1672&height=941","/assets/vendor/framerusercontent.com/images/ZNoy2EuBZPp3LFK6Cq0JbqCE__q-02df8666176e.png"],["https://framerusercontent.com/images/hbnbTgss2QugxRu7m0E0rmBo.jpg?width=736&height=1104","/assets/vendor/framerusercontent.com/images/hbnbTgss2QugxRu7m0E0rmBo__q-ab5b4752f994.jpg"],["https://framerusercontent.com/images/UVEWsJceJxKkIFUPxIXy5QBU.jpg?width=736&height=414","/assets/vendor/framerusercontent.com/images/UVEWsJceJxKkIFUPxIXy5QBU__q-a6041b5b537d.jpg"],["https://framerusercontent.com/images/zZ9IHNEB8LzR6RRvabN65Fh8.jpg?width=735&height=766","/assets/vendor/framerusercontent.com/images/zZ9IHNEB8LzR6RRvabN65Fh8__q-dc56d6ca22c7.jpg"],["https://framerusercontent.com/sites/icons/default-favicon-light.v1.png","/assets/vendor/framerusercontent.com/sites/icons/default-favicon-light.v1.png"],["https://framerusercontent.com/sites/icons/default-favicon-dark.v1.png","/assets/vendor/framerusercontent.com/sites/icons/default-favicon-dark.v1.png"],["https://framerusercontent.com/sites/icons/default-touch-icon.v3.png","/assets/vendor/framerusercontent.com/sites/icons/default-touch-icon.v3.png"]];
export function localizeDecoded(value) {
  if (typeof value === "string") {
    for (const [remote, local] of mediaURLs) value = value.split(remote).join(local);
    return value;
  }
  if (Array.isArray(value)) return value.map(localizeDecoded);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, localizeDecoded(item)]));
  }
  return value;
}
