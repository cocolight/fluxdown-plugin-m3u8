/**
 * 设置读取 —— 一次读齐、强类型。
 *
 * v1.8.0 在 resolver.js:29-48 用 settingBool/settingStr/settingInt 三个函数按需读取，
 * 每个调用点都要自己带默认值，默认值散落在全文件（且与 manifest.json 有重复）。这里改为
 * 单一入口 `readSettings()`：默认值与 manifest 的 `default` 一一对应，缺失时行为不变。
 *
 * 容错口径沿用旧实现（**不要按 SDK 文档收紧**）：布尔值除 `true` 外还认 `"1"/"yes"/"on"`。
 * 沙箱里 number 型设置是字符串序列化的，故 number 一律 `parseInt`。
 */

export interface Settings {
  targetHosts: string;
  solveChallenge: boolean;
  followIframe: boolean;
  detectDash: boolean;
  iframeMaxFollow: number;
  detectSeries: boolean;
  manifestMinItems: number;
  manifestMaxItems: number;
  episodeLinkPattern: string;
  preferResolution: string;
  preferCodec: string;
  autoPick: boolean;
  separateAudio: string;
  audioLang: string;
  audioOnly: boolean;
  nameTemplate: string;
  authCookie: string;
  userAgent: string;
  extraHeadersRaw: string;
  ephemeral: boolean;
  useYtdlp: boolean;
  htmlFallbackYtdlp: boolean;
  remuxToMp4: boolean;
  fixMuxFallback: boolean;
  rangeCapKb: number;
}

/**
 * 「网络 · User-Agent」选 Chrome 时下发的 UA。
 *
 * 与 FluxDown 内置默认 UA 同款（同为 Windows 桌面 Chrome），版本对齐到引擎自带的 145，
 * 避免两份 UA 一新一旧。单一事实源在这里：`lib/http.ts` 的清单兜底也引用它。
 */
export const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36";

/**
 * UA 模式 → 实际下发的字符串；空串表示**不设这个头**。
 *
 * 模式：`chrome`（默认）/ `none`（设置页标签「跟随 FluxDown」）。
 * `none` 的含义分两条链路：下载补丁不设 `userAgent`，由引擎回落到任务 / 队列 / 全局 UA；
 * 插件抓取没有引擎兜底，真的不发这个头。
 * 旧配置兼容：3.0.x 及更早把 UA 字符串直接存在 `userAgent` 里，不在模式集合中就原样下发；
 * 空串同样按「不设这个头」处理，与 v1.8.0 基线一致（parity 依赖这一点）。
 * 3.1.0 的 `custom` 档已下线，残留值回落默认 Chrome——否则这个字符串会被当裸 UA 原样发出去。
 */
function userAgentValue(): string {
  const v = str("userAgent", "chrome").trim();
  if (!v) return "";
  if (v === "chrome") return CHROME_UA;
  if (v === "none") return "";
  if (v === "custom") return CHROME_UA;
  return v;
}

function raw(key: string): string | number | boolean | null | undefined {
  const s = flux.settings;
  return s ? s[key] : undefined;
}

function str(key: string, def: string): string {
  const v = raw(key);
  if (v === undefined || v === null) return def;
  return String(v);
}

function bool(key: string, def: boolean): boolean {
  const v = raw(key);
  if (v === undefined || v === null || v === "") return def;
  if (typeof v === "boolean") return v;
  const s = String(v).trim().toLowerCase();
  return s === "true" || s === "1" || s === "yes" || s === "on";
}

function int(key: string, def: number): number {
  const v = raw(key);
  if (v === undefined || v === null || v === "") return def;
  const n = parseInt(String(v), 10);
  return isNaN(n) ? def : n;
}

export function readSettings(): Settings {
  return {
    targetHosts: str("targetHosts", ""),
    solveChallenge: bool("solveChallenge", true),
    followIframe: bool("followIframe", true),
    detectDash: bool("detectDash", true),
    iframeMaxFollow: int("iframeMaxFollow", 1),
    detectSeries: bool("detectSeries", true),
    manifestMinItems: int("manifestMinItems", 3),
    manifestMaxItems: int("manifestMaxItems", 200),
    episodeLinkPattern: str("episodeLinkPattern", ""),
    preferResolution: str("preferResolution", "best"),
    preferCodec: str("preferCodec", "auto"),
    autoPick: bool("autoPick", false),
    separateAudio: str("separateAudio", "auto"),
    audioLang: str("audioLang", ""),
    audioOnly: bool("audioOnly", false),
    nameTemplate: str("nameTemplate", "{title} {host}"),
    authCookie: str("authCookie", ""),
    userAgent: userAgentValue(),
    extraHeadersRaw: str("extraHeadersRaw", ""),
    ephemeral: bool("ephemeral", false),
    useYtdlp: bool("useYtdlp", false),
    htmlFallbackYtdlp: bool("htmlFallbackYtdlp", true),
    remuxToMp4: bool("remuxToMp4", true),
    fixMuxFallback: bool("fixMuxFallback", true),
    rangeCapKb: int("rangeCapKb", 0),
  };
}
