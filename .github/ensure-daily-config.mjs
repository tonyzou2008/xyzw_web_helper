import fs from "node:fs";

const file = "src/utils/dailyTaskState.js";
let source = fs.readFileSync(file, "utf8");

if (source.includes("data/version.json")) {
  console.log("[ensure-daily-config] already uses data/version.json");
  process.exit(0);
}

const legacy = `  const response = await tokenStore.sendMessageWithPromise(
    tokenId,
    "system_getdatabundlever",
    {},
    15000,
  );
  const version = response?.dataBundleVer;
  if (typeof version !== "string" || !/^[\\w-]+$/.test(version))
    throw new Error("服务器未提供有效的任务配置版本");`;

const fixed = `  // 版本号必须取自 CDN 的 version.json，而不是 WebSocket 的
  // system_getdatabundlever (dataBundleVer)：两者不在同一命名空间，
  // dataBundleVer 对应的数据包不以 data/<ver>/config.json 形式发布。
  const versionResponse = await fetchConfig(
    "https://xxz-xyzw-res.hortorgames.com/data/version.json",
    { signal: AbortSignal.timeout(15000) },
  );
  if (!versionResponse.ok)
    throw new Error("官方任务配置版本读取失败");
  const versionInfo = await versionResponse.json();
  const version = versionInfo?.version;
  if (typeof version !== "string" || !/^[\\w-]+$/.test(version))
    throw new Error("官方未提供有效的任务配置版本");`;

if (!source.includes(legacy)) {
  console.error(
    "[ensure-daily-config] legacy config-version block not found; upstream changed it, refusing to build",
  );
  process.exit(1);
}

fs.writeFileSync(file, source.replace(legacy, fixed));
console.log("[ensure-daily-config] patched to use data/version.json");
